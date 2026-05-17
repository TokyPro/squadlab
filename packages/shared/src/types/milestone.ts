export type MilestoneStatus = 'UPCOMING' | 'REACHED' | 'DELAYED' | 'POSTPONED';

export interface Milestone {
  id: string;
  phaseId: string;
  projectId: string;
  name: string;
  description: string;
  weekPlanned: number;
  weekActual: number | null;
  status: MilestoneStatus;
  successCriteria: string;
  isCritical: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMilestoneDto {
  phaseId: string;
  projectId: string;
  name: string;
  description?: string;
  weekPlanned: number;
  successCriteria?: string;
  isCritical?: boolean;
}

export interface UpdateMilestoneDto {
  name?: string;
  description?: string;
  weekPlanned?: number;
  weekActual?: number | null;
  status?: MilestoneStatus;
  successCriteria?: string;
  isCritical?: boolean;
}
