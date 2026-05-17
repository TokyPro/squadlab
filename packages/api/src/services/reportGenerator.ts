import Anthropic from '@anthropic-ai/sdk';
import { prisma } from '../db/client.js';
import { env } from '../lib/env.js';

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

async function collectData(weekNumber: number, year: number) {
  const [members, projects, weeklyData, blockedPhases, milestones] = await Promise.all([
    prisma.member.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, name: true, role: true, skills: true, avatarColor: true },
    }),
    prisma.project.findMany({
      where: { status: { not: 'CANCELLED' } },
      select: {
        name: true, status: true, progressPct: true, endDate: true,
        lead: { select: { name: true } },
        phases: {
          where: { status: { in: ['IN_PROGRESS', 'BLOCKED'] } },
          select: { name: true, status: true, progressPct: true },
        },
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
    prisma.milestone.findMany({
      where: { status: { in: ['UPCOMING', 'DELAYED'] }, isCritical: true },
      include: { project: { select: { name: true } } },
    }),
  ]);

  return { members, projects, weeklyData, blockedPhases, milestones };
}

export async function generateWeeklyReport(weekNumber: number, year: number): Promise<string> {
  const data = await collectData(weekNumber, year);
  const avgWorkload = data.weeklyData.length
    ? Math.round(data.weeklyData.reduce((s, d) => s + d.workloadPct, 0) / data.weeklyData.length)
    : 0;

  const prompt = `Génère un rapport hebdomadaire complet pour le Squad Lab (semaine ${weekNumber}, ${year}).

DONNÉES ACTUELLES :
Membres (${data.members.length}) : ${data.members.map((m) => m.name).join(', ')}
Charge moyenne équipe : ${avgWorkload}%
Charges individuelles :
${data.weeklyData.map((d) => `- ${d.member.name}: ${d.workloadPct}% (${d.hoursWorked}h, ${d.tasksCompleted} tâches)`).join('\n')}

Projets :
${data.projects.map((p) => `- ${p.name}: ${p.status} | ${p.progressPct}% | Lead: ${p.lead.name}`).join('\n')}

Phases bloquées : ${data.blockedPhases.map((ph) => `${ph.project.name}→${ph.name}`).join(', ') || 'Aucune'}
Jalons critiques à venir : ${data.milestones.map((m) => `${m.project.name}: ${m.name} (S${m.weekPlanned})`).join(', ') || 'Aucun'}

Structure requise du rapport :
1. RÉSUMÉ EXÉCUTIF (3-4 phrases synthétisant la semaine)
2. KPIs CLÉS (charge équipe, projets actifs, tâches complétées)
3. ÉTAT DES PROJETS (statut, risques, points bloquants)
4. ANALYSE DE L'ÉQUIPE (charge, surcharges, disponibilités)
5. JALONS & PLANNING (jalons atteints, à venir, en retard)
6. RECOMMANDATIONS IA (3-5 actions prioritaires concrètes)
7. ALERTES (projets en retard, membres surchargés)

Réponds en français. Style professionnel et concis. Utilise **gras** pour les éléments importants.`;

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2000,
    messages: [{ role: 'user', content: prompt }],
  });

  const firstBlock = response.content[0];
  if (!firstBlock || firstBlock.type !== 'text') return '';
  return firstBlock.text;
}

export function buildReportHtml(content: string, weekNumber: number, year: number): string {
  const mdHtml = content
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/_(.*?)_/g, '<em>$1</em>')
    .replace(/^## (.*)/gm, '<h2>$1</h2>')
    .replace(/^### (.*)/gm, '<h3>$1</h3>')
    .replace(/^# (.*)/gm, '<h1>$1</h1>')
    .replace(/^- (.*)/gm, '<li>$1</li>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 13px; line-height: 1.6; color: #1a1a2e; padding: 40px; max-width: 800px; margin: 0 auto; }
  h1 { font-size: 22px; font-weight: 800; color: #1a1a2e; margin-bottom: 4px; }
  h2 { font-size: 15px; font-weight: 700; color: oklch(50% 0.16 145); text-transform: uppercase; letter-spacing: .06em; border-bottom: 2px solid oklch(95% 0.04 145); padding-bottom: 4px; margin-top: 24px; }
  h3 { font-size: 13px; font-weight: 700; color: #1a1a2e; }
  .header { border-bottom: 2px solid oklch(50% 0.16 145); padding-bottom: 16px; margin-bottom: 24px; }
  .badge { display: inline-block; background: oklch(95% 0.04 145); color: oklch(50% 0.16 145); padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; font-family: monospace; }
  li { margin-bottom: 4px; }
  strong { color: oklch(32% 0.12 145); }
  .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e0e0e0; font-size: 11px; color: #888; text-align: center; font-family: monospace; }
</style>
</head>
<body>
  <div class="header">
    <h1>Rapport Hebdomadaire · Squad Lab</h1>
    <div style="margin-top:6px">
      <span class="badge">Semaine ${weekNumber} · ${year}</span>
      <span style="margin-left:8px;font-size:11px;color:#888;font-family:monospace">Généré le ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
    </div>
  </div>
  <div class="content"><p>${mdHtml}</p></div>
  <div class="footer">Rapport généré automatiquement par Squad Lab IA · Claude API · SELECT ONLY</div>
</body>
</html>`;
}
