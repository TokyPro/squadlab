import { prisma } from '../db/client.js';

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

// ─── Project export ────────────────────────────────────

export interface ProjectExportData {
  id: string;
  name: string;
  description: string;
  type: string;
  priority: string;
  status: string;
  progressPct: number;
  startDate: Date;
  endDate: Date;
  lead: { name: string; avatarInitials: string; avatarColor: string };
  phases: Array<{
    id: string;
    name: string;
    description: string;
    weekStart: number;
    weekEnd: number;
    status: string;
    progressPct: number;
    assignedMember: { name: string; avatarInitials: string } | null;
    milestones: Array<{
      name: string;
      weekPlanned: number;
      status: string;
      isCritical: boolean;
      successCriteria: string;
    }>;
  }>;
  allocations: Array<{
    allocationPct: number;
    member: { name: string; avatarInitials: string; avatarColor: string; role: string };
  }>;
}

export async function getProjectExportData(id: string): Promise<ProjectExportData | null> {
  const project = await prisma.project.findUnique({
    where: { id },
    select: {
      id: true, name: true, description: true, type: true,
      priority: true, status: true, progressPct: true,
      startDate: true, endDate: true,
      lead: { select: { name: true, avatarInitials: true, avatarColor: true } },
      phases: {
        orderBy: { weekStart: 'asc' },
        select: {
          id: true, name: true, description: true,
          weekStart: true, weekEnd: true, status: true, progressPct: true,
          assignedMember: { select: { name: true, avatarInitials: true } },
          milestones: {
            orderBy: { weekPlanned: 'asc' },
            select: { name: true, weekPlanned: true, status: true, isCritical: true, successCriteria: true },
          },
        },
      },
      allocations: {
        select: {
          allocationPct: true,
          member: { select: { name: true, avatarInitials: true, avatarColor: true, role: true } },
        },
      },
    },
  });
  return project as ProjectExportData | null;
}

// ─── Team export ───────────────────────────────────────

export interface MemberExportData {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  hiredAt: Date;
  skills: string[];
  avatarInitials: string;
  avatarColor: string;
  currentWorkload: number;
  hoursWorked: number;
  tasksCompleted: number;
  projects: string[];
}

export async function getTeamExportData(): Promise<MemberExportData[]> {
  const now = new Date();
  const week = getWeekNumber(now);
  const year = now.getFullYear();

  const [members, weeklyData, allocations] = await Promise.all([
    prisma.member.findMany({
      where: { status: { not: 'INACTIVE' } },
      select: {
        id: true, name: true, email: true, role: true, status: true,
        hiredAt: true, skills: true, avatarInitials: true, avatarColor: true,
      },
      orderBy: { name: 'asc' },
    }),
    prisma.weeklyData.findMany({
      where: { weekNumber: week, year },
      select: { memberId: true, workloadPct: true, hoursWorked: true, tasksCompleted: true },
    }),
    prisma.allocation.findMany({
      where: { project: { status: { in: ['IN_PROGRESS', 'BLOCKED', 'PLANNING'] } } },
      select: {
        memberId: true,
        project: { select: { name: true } },
      },
    }),
  ]);

  const workloadMap = new Map(weeklyData.map((d) => [d.memberId, d]));
  const allocationMap = new Map<string, string[]>();
  for (const a of allocations) {
    const arr = allocationMap.get(a.memberId) ?? [];
    arr.push(a.project.name);
    allocationMap.set(a.memberId, arr);
  }

  return members.map((m) => {
    const wd = workloadMap.get(m.id);
    return {
      ...m,
      currentWorkload: wd?.workloadPct ?? 0,
      hoursWorked: wd?.hoursWorked ?? 0,
      tasksCompleted: wd?.tasksCompleted ?? 0,
      projects: allocationMap.get(m.id) ?? [],
    };
  });
}

// ─── Planning / Gantt export ───────────────────────────

export interface PlanningExportData {
  weekFrom: number;
  weekTo: number;
  year: number;
  projects: Array<{
    id: string;
    name: string;
    status: string;
    progressPct: number;
    lead: { avatarInitials: string; avatarColor: string };
    phases: Array<{
      name: string;
      weekStart: number;
      weekEnd: number;
      status: string;
      progressPct: number;
    }>;
  }>;
}

export async function getPlanningExportData(
  weekFrom?: number,
  weekTo?: number,
  year?: number,
): Promise<PlanningExportData> {
  const now = new Date();
  const currentWeek = getWeekNumber(now);
  const currentYear = year ?? now.getFullYear();
  const from = weekFrom ?? Math.max(1, currentWeek - 4);
  const to   = weekTo   ?? currentWeek + 8;

  const projects = await prisma.project.findMany({
    where: { status: { in: ['IN_PROGRESS', 'BLOCKED', 'PLANNING', 'DELIVERED'] } },
    select: {
      id: true, name: true, status: true, progressPct: true,
      lead: { select: { avatarInitials: true, avatarColor: true } },
      phases: {
        where: { weekEnd: { gte: from }, weekStart: { lte: to } },
        orderBy: { weekStart: 'asc' },
        select: { name: true, weekStart: true, weekEnd: true, status: true, progressPct: true },
      },
    },
    orderBy: { progressPct: 'desc' },
    take: 12,
  });

  return { weekFrom: from, weekTo: to, year: currentYear, projects };
}

// ─── Dashboard export ──────────────────────────────────

export interface DashboardExportData {
  generatedAt: Date;
  weekNumber: number;
  year: number;
  kpis: {
    activeMembers: number;
    maxMembers: number;
    activeProjects: number;
    deliveredProjects: number;
    delayedProjects: number;
    completedTasksThisWeek: number;
    criticalAlerts: number;
  };
  alerts: Array<{ type: string; title: string; message: string }>;
  topProjects: Array<{
    name: string;
    status: string;
    progressPct: number;
    lead: { name: string; avatarInitials: string; avatarColor: string };
  }>;
  workload: Array<{
    name: string;
    avatarInitials: string;
    avatarColor: string;
    workloadPct: number;
    hoursWorked: number;
    tasksCompleted: number;
  }>;
}

export async function getDashboardExportData(): Promise<DashboardExportData> {
  const now = new Date();
  const week = getWeekNumber(now);
  const year = now.getFullYear();

  const [activeMembers, projectCounts, weeklyTasks, criticalMilestones, topProjects, workload, blockedProjects, overloaded] = await Promise.all([
    prisma.member.count({ where: { status: 'ACTIVE' } }),
    prisma.project.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.weeklyData.aggregate({ where: { weekNumber: week, year }, _sum: { tasksCompleted: true } }),
    prisma.milestone.count({ where: { status: 'DELAYED', isCritical: true } }),
    prisma.project.findMany({
      where: { status: { in: ['IN_PROGRESS', 'BLOCKED'] } },
      select: {
        name: true, status: true, progressPct: true,
        lead: { select: { name: true, avatarInitials: true, avatarColor: true } },
      },
      orderBy: { progressPct: 'desc' },
      take: 6,
    }),
    prisma.weeklyData.findMany({
      where: { weekNumber: week, year },
      include: { member: { select: { name: true, avatarInitials: true, avatarColor: true } } },
      orderBy: { workloadPct: 'desc' },
    }),
    prisma.project.findMany({
      where: { status: 'BLOCKED' },
      select: { name: true, phases: { where: { status: 'BLOCKED' }, select: { name: true }, take: 1 } },
    }),
    prisma.weeklyData.findMany({
      where: { weekNumber: week, year, workloadPct: { gte: 90 } },
      include: { member: { select: { name: true } } },
    }),
  ]);

  const byStatus = Object.fromEntries(projectCounts.map((p) => [p.status, p._count._all]));
  const alerts: DashboardExportData['alerts'] = [];
  for (const p of blockedProjects) {
    alerts.push({ type: 'danger', title: p.name, message: `Projet bloqué${p.phases[0] ? ` — ${p.phases[0].name}` : ''}` });
  }
  for (const d of overloaded) {
    alerts.push({ type: 'warn', title: d.member.name, message: `Chargé à ${d.workloadPct}% — risque de surcharge` });
  }

  return {
    generatedAt: now,
    weekNumber: week,
    year,
    kpis: {
      activeMembers,
      maxMembers: 10,
      activeProjects: (byStatus['IN_PROGRESS'] ?? 0) + (byStatus['BLOCKED'] ?? 0),
      deliveredProjects: byStatus['DELIVERED'] ?? 0,
      delayedProjects: byStatus['BLOCKED'] ?? 0,
      completedTasksThisWeek: weeklyTasks._sum.tasksCompleted ?? 0,
      criticalAlerts: criticalMilestones,
    },
    alerts,
    topProjects,
    workload: workload.map((d) => ({
      name: d.member.name,
      avatarInitials: d.member.avatarInitials,
      avatarColor: d.member.avatarColor,
      workloadPct: d.workloadPct,
      hoursWorked: d.hoursWorked,
      tasksCompleted: d.tasksCompleted,
    })),
  };
}
