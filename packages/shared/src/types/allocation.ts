export interface Allocation {
  id: string;
  memberId: string;
  projectId: string;
  allocationPct: number;
  startDate: string;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAllocationDto {
  memberId: string;
  projectId: string;
  allocationPct: number;
  startDate: string;
  endDate?: string;
}

export interface UpdateAllocationDto {
  allocationPct?: number;
  startDate?: string;
  endDate?: string | null;
}
