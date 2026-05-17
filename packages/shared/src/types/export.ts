export type ExportType = 'project' | 'team' | 'planning' | 'dashboard';

export interface ExportFilenameParams {
  type: ExportType;
  slug?: string;
  date?: Date;
}

export interface PlanningExportQuery {
  weekFrom?: number;
  weekTo?: number;
  year?: number;
}
