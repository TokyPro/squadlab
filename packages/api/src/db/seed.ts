import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database from prototype data...');

  // ─── MEMBERS ────────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('squadlab2026', 10);

  const alice = await prisma.member.upsert({
    where: { email: 'alice.martin@squadlab.io' },
    update: {},
    create: {
      name: 'Alice Martin',
      email: 'alice.martin@squadlab.io',
      passwordHash,
      role: 'TEAM_LEAD',
      status: 'ACTIVE',
      hiredAt: new Date('2022-03-01'),
      skills: ['React', 'TypeScript', 'Node.js', 'Claude API', 'Architecture'],
      avatarInitials: 'AM',
      avatarColor: 'oklch(52% 0.18 255)',
    },
  });

  const bob = await prisma.member.upsert({
    where: { email: 'bob.chen@squadlab.io' },
    update: {},
    create: {
      name: 'Bob Chen',
      email: 'bob.chen@squadlab.io',
      passwordHash,
      role: 'MEMBER',
      status: 'ACTIVE',
      hiredAt: new Date('2023-01-15'),
      skills: ['React', 'Redis', 'REST APIs', 'Recharts', 'Testing'],
      avatarInitials: 'BC',
      avatarColor: 'oklch(52% 0.16 145)',
    },
  });

  const charlie = await prisma.member.upsert({
    where: { email: 'charlie.dubois@squadlab.io' },
    update: {},
    create: {
      name: 'Charlie Dubois',
      email: 'charlie.dubois@squadlab.io',
      passwordHash,
      role: 'MEMBER',
      status: 'ACTIVE',
      hiredAt: new Date('2023-06-01'),
      skills: ['React Native', 'iOS', 'Android', 'TypeScript'],
      avatarInitials: 'CD',
      avatarColor: 'oklch(55% 0.14 280)',
    },
  });

  const diana = await prisma.member.upsert({
    where: { email: 'diana.ross@squadlab.io' },
    update: {},
    create: {
      name: 'Diana Ross',
      email: 'diana.ross@squadlab.io',
      passwordHash,
      role: 'MEMBER',
      status: 'ACTIVE',
      hiredAt: new Date('2022-09-01'),
      skills: ['Node.js', 'Prisma', 'PostgreSQL', 'Testing', 'DevOps'],
      avatarInitials: 'DR',
      avatarColor: 'oklch(55% 0.14 295)',
    },
  });

  const eve = await prisma.member.upsert({
    where: { email: 'eve.lambert@squadlab.io' },
    update: {},
    create: {
      name: 'Eve Lambert',
      email: 'eve.lambert@squadlab.io',
      passwordHash,
      role: 'MEMBER',
      status: 'ACTIVE',
      hiredAt: new Date('2021-11-01'),
      skills: ['AWS', 'Docker', 'Kubernetes', 'CI/CD', 'Terraform'],
      avatarInitials: 'EL',
      avatarColor: 'oklch(50% 0.14 165)',
    },
  });

  // Manager account
  await prisma.member.upsert({
    where: { email: 'jean.dupont@squadlab.io' },
    update: {},
    create: {
      name: 'Jean Dupont',
      email: 'jean.dupont@squadlab.io',
      passwordHash,
      role: 'MANAGER',
      status: 'ACTIVE',
      hiredAt: new Date('2020-01-01'),
      skills: ['Management', 'Strategy', 'Reporting', 'Planning'],
      avatarInitials: 'JD',
      avatarColor: 'oklch(52% 0.18 255)',
    },
  });

  console.log('✅ Members created');

  // ─── PROJECTS ───────────────────────────────────────────────────────────────
  const proj1 = await prisma.project.upsert({
    where: { id: 'proj-squad-lab-platform' },
    update: {},
    create: {
      id: 'proj-squad-lab-platform',
      name: 'Squad Lab Platform',
      description: 'Dashboard + IA + Planning Gantt',
      type: 'Plateforme interne',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      progressPct: 75,
      leadId: alice.id,
      startDate: new Date('2026-01-05'),
      endDate: new Date('2026-11-27'),
    },
  });

  const proj2 = await prisma.project.upsert({
    where: { id: 'proj-api-analytics' },
    update: {},
    create: {
      id: 'proj-api-analytics',
      name: 'API Analytics',
      description: 'Endpoints REST + Recharts + Redis',
      type: 'API',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      progressPct: 60,
      leadId: bob.id,
      startDate: new Date('2026-02-02'),
      endDate: new Date('2026-10-16'),
    },
  });

  const proj3 = await prisma.project.upsert({
    where: { id: 'proj-backend-refacto' },
    update: {},
    create: {
      id: 'proj-backend-refacto',
      name: 'Refactorisation Backend',
      description: 'Node.js + Prisma ORM + Tests 70%',
      type: 'Refactoring',
      priority: 'CRITICAL',
      status: 'BLOCKED',
      progressPct: 35,
      leadId: diana.id,
      startDate: new Date('2026-03-02'),
      endDate: new Date('2026-09-04'),
    },
  });

  const proj4 = await prisma.project.upsert({
    where: { id: 'proj-infra-cloud' },
    update: {},
    create: {
      id: 'proj-infra-cloud',
      name: 'Infrastructure Cloud',
      description: 'AWS · Docker · CI/CD · Kubernetes',
      type: 'Infrastructure',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      progressPct: 90,
      leadId: eve.id,
      startDate: new Date('2026-01-05'),
      endDate: new Date('2026-05-29'),
    },
  });

  const proj5 = await prisma.project.upsert({
    where: { id: 'proj-mobile-v2' },
    update: {},
    create: {
      id: 'proj-mobile-v2',
      name: 'Mobile App V2',
      description: 'React Native · iOS/Android',
      type: 'Mobile',
      priority: 'MEDIUM',
      status: 'PLANNING',
      progressPct: 15,
      leadId: charlie.id,
      startDate: new Date('2026-05-25'),
      endDate: new Date('2026-12-25'),
    },
  });

  console.log('✅ Projects created');

  // ─── ALLOCATIONS ────────────────────────────────────────────────────────────
  const allocs = [
    { memberId: alice.id, projectId: proj1.id, allocationPct: 60 },
    { memberId: bob.id, projectId: proj1.id, allocationPct: 20 },
    { memberId: charlie.id, projectId: proj1.id, allocationPct: 15 },
    { memberId: bob.id, projectId: proj2.id, allocationPct: 45 },
    { memberId: diana.id, projectId: proj3.id, allocationPct: 50 },
    { memberId: bob.id, projectId: proj3.id, allocationPct: 15 },
    { memberId: eve.id, projectId: proj4.id, allocationPct: 80 },
    { memberId: charlie.id, projectId: proj5.id, allocationPct: 55 },
    { memberId: alice.id, projectId: proj5.id, allocationPct: 35 },
  ];

  for (const alloc of allocs) {
    await prisma.allocation.upsert({
      where: { memberId_projectId: { memberId: alloc.memberId, projectId: alloc.projectId } },
      update: {},
      create: { ...alloc, startDate: new Date('2026-01-05') },
    });
  }

  console.log('✅ Allocations created');

  // ─── PHASES (Squad Lab Platform) ────────────────────────────────────────────
  const phase1 = await prisma.phase.upsert({
    where: { id: 'phase-slp-1' },
    update: {},
    create: {
      id: 'phase-slp-1',
      projectId: proj1.id,
      name: 'Specs & Design',
      description: 'CDC, schéma BD, maquettes, architecture',
      weekStart: 1,
      weekEnd: 3,
      status: 'COMPLETED',
      progressPct: 100,
      assignedMemberId: alice.id,
    },
  });

  const phase2 = await prisma.phase.upsert({
    where: { id: 'phase-slp-2' },
    update: {},
    create: {
      id: 'phase-slp-2',
      projectId: proj1.id,
      name: 'Backend & BD',
      description: 'API RESTful, modèles, auth, tests',
      weekStart: 4,
      weekEnd: 7,
      status: 'COMPLETED',
      progressPct: 100,
      assignedMemberId: diana.id,
    },
  });

  const phase3 = await prisma.phase.upsert({
    where: { id: 'phase-slp-3' },
    update: {},
    create: {
      id: 'phase-slp-3',
      projectId: proj1.id,
      name: 'Frontend & Dashboard',
      description: 'UI web, dashboard, Gantt, graphiques',
      weekStart: 8,
      weekEnd: 12,
      status: 'IN_PROGRESS',
      progressPct: 65,
      assignedMemberId: alice.id,
    },
  });

  const phase4 = await prisma.phase.upsert({
    where: { id: 'phase-slp-4' },
    update: {},
    create: {
      id: 'phase-slp-4',
      projectId: proj1.id,
      name: 'Rapports & IA',
      description: 'PDF auto, Claude API, widget flottant',
      weekStart: 13,
      weekEnd: 20,
      status: 'TO_PLAN',
      progressPct: 0,
      assignedMemberId: alice.id,
    },
  });

  // Dependencies
  await prisma.phaseDependency.upsert({
    where: { phaseId_dependsOnPhaseId: { phaseId: phase2.id, dependsOnPhaseId: phase1.id } },
    update: {},
    create: { phaseId: phase2.id, dependsOnPhaseId: phase1.id },
  });
  await prisma.phaseDependency.upsert({
    where: { phaseId_dependsOnPhaseId: { phaseId: phase3.id, dependsOnPhaseId: phase2.id } },
    update: {},
    create: { phaseId: phase3.id, dependsOnPhaseId: phase2.id },
  });
  await prisma.phaseDependency.upsert({
    where: { phaseId_dependsOnPhaseId: { phaseId: phase4.id, dependsOnPhaseId: phase3.id } },
    update: {},
    create: { phaseId: phase4.id, dependsOnPhaseId: phase3.id },
  });

  console.log('✅ Phases & dependencies created');

  // ─── MILESTONES ─────────────────────────────────────────────────────────────
  await prisma.milestone.upsert({
    where: { id: 'ms-slp-1' },
    update: {},
    create: {
      id: 'ms-slp-1',
      phaseId: phase1.id,
      projectId: proj1.id,
      name: 'CDC validé',
      weekPlanned: 3,
      weekActual: 3,
      status: 'REACHED',
      successCriteria: 'Document signé par le manager',
      isCritical: true,
    },
  });

  await prisma.milestone.upsert({
    where: { id: 'ms-slp-2' },
    update: {},
    create: {
      id: 'ms-slp-2',
      phaseId: phase2.id,
      projectId: proj1.id,
      name: 'API v1 opérationnelle',
      weekPlanned: 7,
      weekActual: 7,
      status: 'REACHED',
      successCriteria: 'Tous les endpoints CRUD répondent, tests coverage 70%',
      isCritical: true,
    },
  });

  await prisma.milestone.upsert({
    where: { id: 'ms-slp-3' },
    update: {},
    create: {
      id: 'ms-slp-3',
      phaseId: phase3.id,
      projectId: proj1.id,
      name: 'Dashboard beta',
      weekPlanned: 12,
      status: 'UPCOMING',
      successCriteria: 'Dashboard complet avec données réelles, Gantt interactif',
      isCritical: true,
    },
  });

  await prisma.milestone.upsert({
    where: { id: 'ms-slp-4' },
    update: {},
    create: {
      id: 'ms-slp-4',
      phaseId: phase4.id,
      projectId: proj1.id,
      name: 'Agent IA live',
      weekPlanned: 20,
      status: 'UPCOMING',
      successCriteria: 'Widget IA répond en < 10s, génère PDF',
      isCritical: true,
    },
  });

  console.log('✅ Milestones created');

  // ─── WEEKLY DATA (S20 2026) ──────────────────────────────────────────────────
  const weeklyEntries = [
    { memberId: alice.id, workloadPct: 95, hoursWorked: 47, tasksCompleted: 8 },
    { memberId: bob.id, workloadPct: 45, hoursWorked: 22, tasksCompleted: 5 },
    { memberId: charlie.id, workloadPct: 70, hoursWorked: 35, tasksCompleted: 4 },
    { memberId: diana.id, workloadPct: 55, hoursWorked: 27, tasksCompleted: 3 },
    { memberId: eve.id, workloadPct: 80, hoursWorked: 40, tasksCompleted: 6 },
  ];

  for (const entry of weeklyEntries) {
    await prisma.weeklyData.upsert({
      where: { memberId_weekNumber_year: { memberId: entry.memberId, weekNumber: 20, year: 2026 } },
      update: {},
      create: { ...entry, weekNumber: 20, year: 2026 },
    });
  }

  console.log('✅ Weekly data created');
  console.log('🎉 Seed complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
