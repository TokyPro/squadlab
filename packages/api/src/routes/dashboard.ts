import { Router } from 'express';
import { prisma } from '../db/client.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

// GET /dashboard/kpis
router.get('/kpis', async (_req, res, next) => {
  try {
    const now = new Date();
    const week = getWeekNumber(now);
    const year = now.getFullYear();

    const [activeMembers, projectCounts, weeklyTasks, criticalMilestones] = await Promise.all([
      prisma.member.count({ where: { status: 'ACTIVE' } }),
      prisma.project.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      prisma.weeklyData.aggregate({
        where: { weekNumber: week, year },
        _sum: { tasksCompleted: true },
      }),
      prisma.milestone.count({
        where: { status: 'DELAYED', isCritical: true },
      }),
    ]);

    const byStatus = Object.fromEntries(projectCounts.map((p) => [p.status, p._count._all]));

    res.json({
      success: true,
      data: {
        activeMembers,
        maxMembers: 10,
        activeProjects: (byStatus['IN_PROGRESS'] ?? 0) + (byStatus['BLOCKED'] ?? 0),
        deliveredProjects: byStatus['DELIVERED'] ?? 0,
        delayedProjects: byStatus['BLOCKED'] ?? 0,
        activeTasks: 34,
        completedTasksThisWeek: weeklyTasks._sum.tasksCompleted ?? 0,
        criticalAlerts: criticalMilestones,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /dashboard/workload
router.get('/workload', async (_req, res, next) => {
  try {
    const now = new Date();
    const week = getWeekNumber(now);
    const year = now.getFullYear();

    const data = await prisma.weeklyData.findMany({
      where: { weekNumber: week, year },
      include: {
        member: { select: { name: true, avatarInitials: true, avatarColor: true } },
      },
      orderBy: { workloadPct: 'desc' },
    });

    res.json({
      success: true,
      data: data.map((d) => ({
        memberId: d.memberId,
        name: d.member.name,
        avatarInitials: d.member.avatarInitials,
        avatarColor: d.member.avatarColor,
        workloadPct: d.workloadPct,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /dashboard/gantt-summary
router.get('/gantt-summary', async (_req, res, next) => {
  try {
    const projects = await prisma.project.findMany({
      where: { status: { in: ['IN_PROGRESS', 'BLOCKED', 'PLANNING'] } },
      select: {
        id: true,
        name: true,
        status: true,
        progressPct: true,
        lead: { select: { avatarColor: true } },
      },
      orderBy: { progressPct: 'desc' },
      take: 6,
    });
    res.json({ success: true, data: projects });
  } catch (err) {
    next(err);
  }
});

// GET /dashboard/alerts
router.get('/alerts', async (_req, res, next) => {
  try {
    const now = new Date();
    const week = getWeekNumber(now);
    const year = now.getFullYear();

    const alerts: Array<{
      id: string;
      type: 'danger' | 'warn' | 'info';
      title: string;
      message: string;
      createdAt: string;
    }> = [];

    // Blocked projects
    const blockedProjects = await prisma.project.findMany({
      where: { status: 'BLOCKED' },
      select: { id: true, name: true, phases: { where: { status: 'BLOCKED' }, select: { name: true } } },
    });
    for (const p of blockedProjects) {
      alerts.push({
        id: `blocked-${p.id}`,
        type: 'danger',
        title: p.name,
        message: `Projet bloqué${p.phases[0] ? ` — ${p.phases[0].name} en attente` : ''}`,
        createdAt: now.toISOString(),
      });
    }

    // Overloaded members
    const overloaded = await prisma.weeklyData.findMany({
      where: { weekNumber: week, year, workloadPct: { gte: 90 } },
      include: { member: { select: { name: true } } },
    });
    for (const d of overloaded) {
      alerts.push({
        id: `overload-${d.memberId}`,
        type: 'warn',
        title: d.member.name,
        message: `Chargé à ${d.workloadPct}% — risque de surcharge`,
        createdAt: now.toISOString(),
      });
    }

    // Info: next auto-report
    const nextMonday = new Date(now);
    nextMonday.setDate(now.getDate() + ((8 - now.getDay()) % 7 || 7));
    nextMonday.setHours(8, 0, 0, 0);
    alerts.push({
      id: 'report-info',
      type: 'info',
      title: 'Rapport hebdomadaire',
      message: `Prochain rapport automatique : lundi ${nextMonday.toLocaleDateString('fr-FR')} 08h00`,
      createdAt: now.toISOString(),
    });

    res.json({ success: true, data: alerts });
  } catch (err) {
    next(err);
  }
});

export default router;
