export type ProjectStatus = 'PLANNING' | 'IN_PROGRESS' | 'BLOCKED' | 'DELIVERED' | 'CANCELLED';
export type ProjectPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface Project {
  id: string;
  name: string;
  description: string;
  type: string;
  priority: ProjectPriority;
  status: ProjectStatus;
  leadId: string;
  startDate: string;
  endDate: string;
  progressPct: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSummary extends Project {
  leadName: string;
  leadInitials: string;
  leadColor: string;
  teamSize: number;
}

export interface CreateProjectDto {
  name: string;
  description: string;
  type: string;
  priority: ProjectPriority;
  leadId: string;
  startDate: string;
  endDate: string;
}

export interface UpdateProjectDto {
  name?: string;
  description?: string;
  type?: string;
  priority?: ProjectPriority;
  status?: ProjectStatus;
  leadId?: string;
  startDate?: string;
  endDate?: string;
  progressPct?: number;
}
