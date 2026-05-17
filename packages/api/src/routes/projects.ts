import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/client.js';
import { parseCSV } from '../lib/csvParser.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

const createSchema = z.object({
  name: z.string().min(1),
  description: z.string().default(''),
  type: z.string().default('Software'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  leadId: z.string().uuid(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  type: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  status: z.enum(['PLANNING', 'IN_PROGRESS', 'BLOCKED', 'DELIVERED', 'CANCELLED']).optional(),
  leadId: z.string().uuid().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  progressPct: z.number().int().min(0).max(100).optional(),
});

const projectSelect = {
  id: true,
  name: true,
  description: true,
  type: true,
  priority: true,
  status: true,
  progressPct: true,
  leadId: true,
  startDate: true,
  endDate: true,
  createdAt: true,
  updatedAt: true,
  lead: { select: { name: true, avatarInitials: true, avatarColor: true } },
  _count: { select: { allocations: true } },
};

// GET /projects
router.get('/', async (req, res, next) => {
  try {
    const status = req.query['status'] as string | undefined;
    const projects = await prisma.project.findMany({
      where: status ? { status: status as 'IN_PROGRESS' } : {},
      select: projectSelect,
      orderBy: { updatedAt: 'desc' },
    });
    res.json({ success: true, data: projects });
  } catch (err) {
    next(err);
  }
});

// GET /projects/:id
router.get('/:id', async (req, res, next) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params['id'] },
      select: {
        ...projectSelect,
        allocations: {
          include: { member: { select: { id: true, name: true, avatarInitials: true, avatarColor: true } } },
        },
        phases: {
          orderBy: { weekStart: 'asc' },
          include: {
            milestones: { orderBy: { weekPlanned: 'asc' } },
            assignedMember: { select: { name: true, avatarInitials: true } },
            dependsOn: { select: { dependsOnPhaseId: true } },
          },
        },
        weeklyData: { orderBy: [{ year: 'desc' }, { weekNumber: 'desc' }], take: 8 },
      },
    });
    if (!project) {
      res.status(404).json({ success: false, error: 'Projet non trouvé' });
      return;
    }
    res.json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
});

// POST /projects/import
router.post('/import', requireRole('MANAGER', 'TEAM_LEAD'), async (req, res, next) => {
  try {
    const { csv } = z.object({ csv: z.string().min(1) }).parse(req.body);
    const rows = parseCSV(csv);
    let created = 0;
    const errors: Array<{ row: number; error: string }> = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      try {
        const name = row['name'] ?? '';
        const leadEmail = row['leademail'] ?? row['lead_email'] ?? row['lead'] ?? '';
        const startDate = row['startdate'] ?? row['start_date'] ?? '';
        const endDate = row['enddate'] ?? row['end_date'] ?? '';
        const priority = (row['priority'] ?? 'MEDIUM').toUpperCase();
        const status = (row['status'] ?? 'PLANNING').toUpperCase();

        if (!name || !leadEmail || !startDate || !endDate) {
          errors.push({ row: i + 2, error: 'Colonnes name, leadEmail, startDate, endDate requises' });
          continue;
        }
        if (!['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(priority)) {
          errors.push({ row: i + 2, error: `Priorité invalide: ${priority}` });
          continue;
        }
        if (!['PLANNING', 'IN_PROGRESS', 'BLOCKED', 'DELIVERED', 'CANCELLED'].includes(status)) {
          errors.push({ row: i + 2, error: `Statut invalide: ${status}` });
          continue;
        }

        const lead = await prisma.member.findUnique({ where: { email: leadEmail } });
        if (!lead) {
          errors.push({ row: i + 2, error: `Lead introuvable: ${leadEmail}` });
          continue;
        }

        await prisma.project.create({
          data: {
            name,
            description: row['description'] ?? '',
            type: row['type'] ?? 'Software',
            priority: priority as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
            status: status as 'PLANNING' | 'IN_PROGRESS' | 'BLOCKED' | 'DELIVERED' | 'CANCELLED',
            leadId: lead.id,
            startDate: new Date(startDate),
            endDate: new Date(endDate),
          },
        });
        created++;
      } catch (err) {
        errors.push({ row: i + 2, error: err instanceof Error ? err.message : 'Erreur inconnue' });
      }
    }

    res.json({ success: true, data: { created, errors } });
  } catch (err) {
    next(err);
  }
});

// POST /projects
router.post('/', requireRole('MANAGER', 'TEAM_LEAD'), async (req, res, next) => {
  try {
    const body = createSchema.parse(req.body);
    const project = await prisma.project.create({
      data: {
        ...body,
        startDate: new Date(body.startDate),
        endDate: new Date(body.endDate),
      },
    });
    res.status(201).json({ success: true, data: { id: project.id } });
  } catch (err) {
    next(err);
  }
});

// PUT /projects/:id
router.put('/:id', requireRole('MANAGER', 'TEAM_LEAD'), async (req, res, next) => {
  try {
    const body = updateSchema.parse(req.body);
    const project = await prisma.project.update({
      where: { id: req.params['id'] as string },
      data: {
        ...body,
        ...(body.startDate ? { startDate: new Date(body.startDate) } : {}),
        ...(body.endDate ? { endDate: new Date(body.endDate) } : {}),
      },
    });
    res.json({ success: true, data: { id: project.id } });
  } catch (err) {
    next(err);
  }
});

// DELETE /projects/:id
router.delete('/:id', requireRole('MANAGER'), async (req, res, next) => {
  try {
    await prisma.project.update({
      where: { id: req.params['id'] as string },
      data: { status: 'CANCELLED' },
    });
    res.json({ success: true, data: null });
  } catch (err) {
    next(err);
  }
});

// GET /projects/:id/phases
router.get('/:id/phases', async (req, res, next) => {
  try {
    const phases = await prisma.phase.findMany({
      where: { projectId: req.params['id'] },
      orderBy: { weekStart: 'asc' },
      include: {
        milestones: { orderBy: { weekPlanned: 'asc' } },
        assignedMember: { select: { name: true, avatarInitials: true, avatarColor: true } },
        dependsOn: { select: { dependsOnPhaseId: true } },
      },
    });
    res.json({ success: true, data: phases });
  } catch (err) {
    next(err);
  }
});

// POST /projects/:id/phases
router.post('/:id/phases', requireRole('MANAGER', 'TEAM_LEAD'), async (req, res, next) => {
  try {
    const body = z
      .object({
        name: z.string().min(1),
        description: z.string().default(''),
        weekStart: z.number().int().min(1),
        weekEnd: z.number().int().min(1),
        assignedMemberId: z.string().uuid().optional(),
        dependsOnPhaseIds: z.array(z.string().uuid()).default([]),
      })
      .parse(req.body);

    const phase = await prisma.phase.create({
      data: {
        projectId: req.params['id'] as string,
        name: body.name,
        description: body.description,
        weekStart: body.weekStart,
        weekEnd: body.weekEnd,
        assignedMemberId: body.assignedMemberId ?? null,
        dependsOn: {
          create: body.dependsOnPhaseIds.map((id) => ({ dependsOnPhaseId: id })),
        },
      },
    });
    res.status(201).json({ success: true, data: { id: phase.id } });
  } catch (err) {
    next(err);
  }
});

// PUT /projects/:id/phases/:phaseId
router.put('/:id/phases/:phaseId', requireRole('MANAGER', 'TEAM_LEAD'), async (req, res, next) => {
  try {
    const body = z
      .object({
        name: z.string().optional(),
        description: z.string().optional(),
        weekStart: z.number().int().optional(),
        weekEnd: z.number().int().optional(),
        status: z.enum(['TO_PLAN', 'IN_PROGRESS', 'COMPLETED', 'DELAYED', 'BLOCKED']).optional(),
        progressPct: z.number().int().min(0).max(100).optional(),
        assignedMemberId: z.string().uuid().nullable().optional(),
      })
      .parse(req.body);

    const phase = await prisma.phase.update({
      where: { id: req.params['phaseId'] as string },
      data: body,
    });
    res.json({ success: true, data: { id: phase.id } });
  } catch (err) {
    next(err);
  }
});

// DELETE /projects/:id/phases/:phaseId
router.delete('/:id/phases/:phaseId', requireRole('MANAGER', 'TEAM_LEAD'), async (req, res, next) => {
  try {
    await prisma.phase.delete({ where: { id: req.params['phaseId'] as string } });
    res.json({ success: true, data: null });
  } catch (err) {
    next(err);
  }
});

// GET /projects/:id/allocations
router.get('/:id/allocations', async (req, res, next) => {
  try {
    const allocations = await prisma.allocation.findMany({
      where: { projectId: req.params['id'] },
      include: {
        member: { select: { id: true, name: true, avatarInitials: true, avatarColor: true, role: true } },
      },
    });
    res.json({ success: true, data: allocations });
  } catch (err) {
    next(err);
  }
});

// POST /projects/:id/allocations
router.post('/:id/allocations', requireRole('MANAGER', 'TEAM_LEAD'), async (req, res, next) => {
  try {
    const body = z
      .object({
        memberId: z.string().uuid(),
        allocationPct: z.number().int().min(1).max(100),
        startDate: z.string().datetime(),
        endDate: z.string().datetime().optional(),
      })
      .parse(req.body);

    const allocation = await prisma.allocation.create({
      data: {
        projectId: req.params['id'] as string,
        memberId: body.memberId,
        allocationPct: body.allocationPct,
        startDate: new Date(body.startDate),
        endDate: body.endDate ? new Date(body.endDate) : null,
      },
    });
    res.status(201).json({ success: true, data: { id: allocation.id } });
  } catch (err) {
    next(err);
  }
});

// PUT /projects/:id/allocations/:allocId
router.put('/:id/allocations/:allocId', requireRole('MANAGER', 'TEAM_LEAD'), async (req, res, next) => {
  try {
    const body = z
      .object({
        allocationPct: z.number().int().min(1).max(100),
        endDate: z.string().datetime().nullable().optional(),
      })
      .parse(req.body);

    const allocation = await prisma.allocation.update({
      where: { id: req.params['allocId'] as string },
      data: {
        allocationPct: body.allocationPct,
        ...(body.endDate !== undefined ? { endDate: body.endDate ? new Date(body.endDate) : null } : {}),
      },
    });
    res.json({ success: true, data: { id: allocation.id } });
  } catch (err) {
    next(err);
  }
});

// DELETE /projects/:id/allocations/:allocId
router.delete('/:id/allocations/:allocId', requireRole('MANAGER', 'TEAM_LEAD'), async (req, res, next) => {
  try {
    await prisma.allocation.delete({ where: { id: req.params['allocId'] as string } });
    res.json({ success: true, data: null });
  } catch (err) {
    next(err);
  }
});

export default router;
