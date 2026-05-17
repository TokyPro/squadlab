import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db/client.js';
import { redis, isRedisAvailable } from '../lib/redis.js';
import { env } from '../lib/env.js';
import { authenticate, type AuthRequest } from '../middleware/auth.js';
import { createProviderRegistry } from '../lib/ai/factory.js';

const router = Router();
router.use(authenticate);

// ─── PROVIDER REGISTRY ──────────────────────────────────
const registry = createProviderRegistry(env.ANTHROPIC_API_KEY, env.GEMINI_API_KEY);

// ─── DEFAULT PROVIDER ───────────────────────────────────
const defaultProviderName = env.AI_DEFAULT_PROVIDER;

const chatSchema = z.object({
  message: z.string().min(1).max(2000),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string() }))
    .default([]),
  provider: z.string().optional(),
  model: z.string().optional(),
});

// GET /ai/providers — list configured providers
router.get('/providers', (_req: AuthRequest, res: Response) => {
  const infos = registry.getProviderInfos();
  res.json({
    success: true,
    data: {
      providers: infos,
      default: defaultProviderName,
    },
  });
});

// POST /ai/chat (streaming SSE)
router.post('/chat', async (req: AuthRequest, res: Response, next) => {
  const start = Date.now();

  try {
    const { message, history, provider: reqProvider, model: reqModel } = chatSchema.parse(req.body);

    // Resolve provider
    const providerName = reqProvider ?? defaultProviderName;
    const provider = registry.getProvider(providerName);
    if (!provider) {
      res.status(400).json({
        success: false,
        error: `Provider '${providerName}' non configuré. Providers disponibles: ${registry.getAvailableProviders().map((p) => p.config.name).join(', ')}`,
      });
      return;
    }

    const model = reqModel ?? provider.config.defaultModel;

    // Validate model exists for this provider
    const validModels = provider.config.models.map((m) => m.id);
    if (reqModel && !validModels.includes(reqModel)) {
      res.status(400).json({
        success: false,
        error: `Modèle '${reqModel}' non valide pour ${providerName}. Modèles: ${validModels.join(', ')}`,
      });
      return;
    }

    // Rate limit: 30 req/min per user (skipped when Redis unavailable)
    if (isRedisAvailable()) {
      const rateKey = `ratelimit:ai:${req.user!.sub}`;
      const count = await redis.incr(rateKey).catch(() => 0);
      if (count === 1) await redis.expire(rateKey, 60).catch(() => null);
      if (count > 30) {
        res.status(429).json({ success: false, error: 'Limite de débit atteinte (30 req/min)' });
        return;
      }
    }

    // Cache check (5 min TTL for identical questions — skipped when Redis unavailable)
    const cacheKey = `ai:cache:${providerName}:${Buffer.from(message).toString('base64').slice(0, 40)}`;
    if (isRedisAvailable()) {
      const cached = await redis.get(cacheKey).catch(() => null);
      if (cached) {
        const parsed = JSON.parse(cached) as { message: string };
        res.json({
          success: true,
          data: {
            message: parsed.message,
            cached: true,
            provider: providerName,
            model,
          },
        });
        return;
      }
    }

    const context = await buildContext();

    const systemPrompt = `Tu es l'agent IA de Squad Lab, assistant de production logicielle.
Tu as accès aux données en lecture seule (SELECT ONLY — tu ne modifies jamais de données).
Réponds en français, de manière concise et structurée avec du markdown.
Utilise **gras** pour les éléments importants, des listes pour la clarté.
Pour les chiffres, utilise des emojis indicateurs : 🔴 critique, 🟡 attention, 🟢 normal.

${context}`;

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Send initial metadata
    res.write(`data: ${JSON.stringify({ meta: { provider: providerName, model } })}\n\n`);

    // Call the provider
    const chatResult = await provider.chat({
      message,
      history,
      systemPrompt,
      model,
    });

    let fullResponse = '';

    for await (const text of chatResult.stream) {
      fullResponse += text;
      res.write(`data: ${JSON.stringify({ text })}\n\n`);
    }

    const usage = await chatResult.finalize();
    const tokensUsed = (usage.inputTokens + usage.outputTokens) || Math.round(fullResponse.length / 4);
    const responseTimeMs = Date.now() - start;

    res.write(`data: ${JSON.stringify({ done: true, tokensUsed, responseTimeMs, provider: providerName, model })}\n\n`);
    res.end();

    // Cache the response (skipped when Redis unavailable)
    if (isRedisAvailable()) {
      await redis.setex(cacheKey, 300, JSON.stringify({ message: fullResponse })).catch(() => null);
    }

    // Audit log (fire & forget)
    prisma.aiAuditLog
      .create({
        data: {
          userId: req.user!.sub,
          question: message,
          responseSnippet: fullResponse.slice(0, 200),
          tokensUsed,
          responseTimeMs,
          provider: providerName,
          model,
        },
      })
      .catch(console.error);
  } catch (err) {
    next(err);
  }
});

// ─── HELPERS ────────────────────────────────────────────

async function buildContext(): Promise<string> {
  const now = new Date();
  const weekNumber = getWeekNumber(now);
  const year = now.getFullYear();

  const [members, projects, weeklyData, blockedPhases, overloadedMembers] = await Promise.all([
    prisma.member.findMany({
      where: { status: 'ACTIVE' },
      select: { name: true, role: true, skills: true },
    }),
    prisma.project.findMany({
      where: { status: { not: 'CANCELLED' } },
      select: {
        name: true,
        status: true,
        progressPct: true,
        endDate: true,
        lead: { select: { name: true } },
        phases: { where: { status: { in: ['IN_PROGRESS', 'BLOCKED'] } }, select: { name: true, status: true } },
      },
    }),
    prisma.weeklyData.findMany({
      where: { weekNumber, year },
      include: { member: { select: { name: true } } },
    }),
    prisma.phase.findMany({
      where: { status: 'BLOCKED' },
      include: { project: { select: { name: true } } },
    }),
    prisma.weeklyData.findMany({
      where: { weekNumber, year, workloadPct: { gte: 85 } },
      include: { member: { select: { name: true } } },
    }),
  ]);

  return `
# CONTEXTE SQUAD LAB — Semaine ${weekNumber} ${year}

## Membres actifs (${members.length})
${members.map((m) => `- ${m.name} (${m.role}) | Compétences: ${m.skills.join(', ')}`).join('\n')}

## Charges hebdomadaires
${weeklyData.map((d) => `- ${d.member.name}: ${d.workloadPct}% (${d.hoursWorked}h, ${d.tasksCompleted} tâches)`).join('\n')}

## Projets (${projects.length})
${projects.map((p) => `- ${p.name}: ${p.status} | ${p.progressPct}% | Lead: ${p.lead.name} | Deadline: ${new Date(p.endDate).toLocaleDateString('fr-FR')}`).join('\n')}

## Phases bloquées
${blockedPhases.length ? blockedPhases.map((ph) => `- ${ph.project.name} → ${ph.name}`).join('\n') : 'Aucune'}

## Membres surchargés (≥85%)
${overloadedMembers.length ? overloadedMembers.map((d) => `- ${d.member.name}: ${d.workloadPct}%`).join('\n') : 'Aucun'}
`.trim();
}

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export default router;
