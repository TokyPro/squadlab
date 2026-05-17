export type PhaseStatus = 'TO_PLAN' | 'IN_PROGRESS' | 'COMPLETED' | 'DELAYED' | 'BLOCKED';

export interface Phase {
  id: string;
  projectId: string;
  name: string;
  description: string;
  weekStart: number;
  weekEnd: number;
  status: PhaseStatus;
  progressPct: number;
  assignedMemberId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PhaseDependency {
  phaseId: string;
  dependsOnPhaseId: string;
}

export interface CreatePhaseDto {
  projectId: string;
  name: string;
  description?: string;
  weekStart: number;
  weekEnd: number;
  assignedMemberId?: string;
  dependsOnPhaseIds?: string[];
}

export interface UpdatePhaseDto {
  name?: string;
  description?: string;
  weekStart?: number;
  weekEnd?: number;
  status?: PhaseStatus;
  progressPct?: number;
  assignedMemberId?: string | null;
}
