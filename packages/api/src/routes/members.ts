import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../db/client.js';
import { parseCSV } from '../lib/csvParser.js';
import { authenticate, requireRole, type AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

const createSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['MANAGER', 'TEAM_LEAD', 'MEMBER']).default('MEMBER'),
  hiredAt: z.string().datetime(),
  skills: z.array(z.string()).default([]),
  avatarColor: z.string().default('oklch(52% 0.18 255)'),
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  role: z.enum(['MANAGER', 'TEAM_LEAD', 'MEMBER']).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'LEAVE']).optional(),
  skills: z.array(z.string()).optional(),
  hiredAt: z.string().datetime().optional(),
});

function initials(name: string) {
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// GET /members
router.get('/', async (_req, res, next) => {
  try {
    const members = await prisma.member.findMany({
      where: { status: { not: 'INACTIVE' } },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        hiredAt: true,
        skills: true,
        avatarInitials: true,
        avatarColor: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { name: 'asc' },
    });
    res.json({ success: true, data: members });
  } catch (err) {
    next(err);
  }
});

// GET /members/workload — charge par membre (semaine courante)
router.get('/workload', async (_req, res, next) => {
  try {
    const now = new Date();
    const weekNumber = getWeekNumber(now);
    const year = now.getFullYear();

    const data = await prisma.weeklyData.findMany({
      where: { weekNumber, year },
      include: {
        member: { select: { name: true, avatarInitials: true, avatarColor: true } },
      },
    });

    const result = data.map((d) => ({
      memberId: d.memberId,
      name: d.member.name,
      avatarInitials: d.member.avatarInitials,
      avatarColor: d.member.avatarColor,
      workloadPct: d.workloadPct,
    }));

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// GET /members/:id
router.get('/:id', async (req, res, next) => {
  try {
    const member = await prisma.member.findUnique({
      where: { id: req.params['id'] },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        hiredAt: true,
        skills: true,
        avatarInitials: true,
        avatarColor: true,
        createdAt: true,
        updatedAt: true,
        allocations: {
          include: { project: { select: { id: true, name: true, status: true, progressPct: true } } },
        },
        weeklyData: { orderBy: [{ year: 'desc' }, { weekNumber: 'desc' }], take: 8 },
      },
    });
    if (!member) {
      res.status(404).json({ success: false, error: 'Membre non trouvé' });
      return;
    }
    res.json({ success: true, data: member });
  } catch (err) {
    next(err);
  }
});

// POST /members/import
router.post('/import', requireRole('MANAGER'), async (req, res, next) => {
  try {
    const { csv } = z.object({ csv: z.string().min(1) }).parse(req.body);
    const rows = parseCSV(csv);
    let created = 0;
    let updated = 0;
    const errors: Array<{ row: number; error: string }> = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      try {
        const name = row['name'] ?? '';
        const email = row['email'] ?? '';
        const role = (row['role'] ?? 'MEMBER').toUpperCase();
        const hiredAtRaw = row['hiredat'] ?? row['hired_at'] ?? '';
        const skillsRaw = row['skills'] ?? '';
        const skills = skillsRaw ? skillsRaw.split(',').map((s) => s.trim()).filter(Boolean) : [];

        if (!name || !email) {
          errors.push({ row: i + 2, error: 'Colonnes name et email requises' });
          continue;
        }
        if (!['MANAGER', 'TEAM_LEAD', 'MEMBER'].includes(role)) {
          errors.push({ row: i + 2, error: `Rôle invalide: ${role}` });
          continue;
        }

        const hiredAt = hiredAtRaw ? new Date(hiredAtRaw) : new Date();
        const existing = await prisma.member.findUnique({ where: { email } });

        if (existing) {
          await prisma.member.update({
            where: { email },
            data: { name, role: role as 'MANAGER' | 'TEAM_LEAD' | 'MEMBER', skills, hiredAt, avatarInitials: initials(name) },
          });
          updated++;
        } else {
          const passwordHash = await bcrypt.hash('squadlab2026', 10);
          await prisma.member.create({
            data: {
              name, email, passwordHash,
              role: role as 'MANAGER' | 'TEAM_LEAD' | 'MEMBER',
              hiredAt, skills,
              avatarInitials: initials(name),
              avatarColor: 'oklch(52% 0.18 255)',
            },
          });
          created++;
        }
      } catch (err) {
        errors.push({ row: i + 2, error: err instanceof Error ? err.message : 'Erreur inconnue' });
      }
    }

    res.json({ success: true, data: { created, updated, errors } });
  } catch (err) {
    next(err);
  }
});

// POST /members
router.post('/', requireRole('MANAGER'), async (req, res, next) => {
  try {
    const body = createSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(body.password, 10);
    const member = await prisma.member.create({
      data: {
        name: body.name,
        email: body.email,
        passwordHash,
        role: body.role,
        hiredAt: new Date(body.hiredAt),
        skills: body.skills,
        avatarInitials: initials(body.name),
        avatarColor: body.avatarColor,
      },
    });
    res.status(201).json({ success: true, data: { id: member.id, name: member.name, email: member.email } });
  } catch (err) {
    next(err);
  }
});

// PUT /members/:id
router.put('/:id', requireRole('MANAGER', 'TEAM_LEAD'), async (req: AuthRequest, res, next) => {
  try {
    const body = updateSchema.parse(req.body);
    // Members can only edit themselves
    if (req.user?.role === 'MEMBER' && req.user.sub !== req.params['id']) {
      res.status(403).json({ success: false, error: 'Accès refusé' });
      return;
    }
    const member = await prisma.member.update({
      where: { id: req.params['id'] as string },
      data: {
        ...body,
        ...(body.name ? { avatarInitials: initials(body.name) } : {}),
        ...(body.hiredAt ? { hiredAt: new Date(body.hiredAt) } : {}),
      },
    });
    res.json({ success: true, data: { id: member.id } });
  } catch (err) {
    next(err);
  }
});

// DELETE /members/:id
router.delete('/:id', requireRole('MANAGER'), async (req, res, next) => {
  try {
    await prisma.member.update({
      where: { id: req.params['id'] as string },
      data: { status: 'INACTIVE' },
    });
    res.json({ success: true, data: null });
  } catch (err) {
    next(err);
  }
});

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export default router;
