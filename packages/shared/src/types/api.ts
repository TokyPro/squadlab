export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
  details?: unknown;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface DashboardKpis {
  activeMembers: number;
  maxMembers: number;
  activeProjects: number;
  deliveredProjects: number;
  delayedProjects: number;
  activeTasks: number;
  completedTasksThisWeek: number;
  criticalAlerts: number;
}

export interface DashboardAlert {
  id: string;
  type: 'danger' | 'warn' | 'info' | 'success';
  title: string;
  message: string;
  createdAt: string;
}
