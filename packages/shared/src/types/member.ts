export type MemberRole = 'MANAGER' | 'TEAM_LEAD' | 'MEMBER';
export type MemberStatus = 'ACTIVE' | 'INACTIVE' | 'LEAVE';

export interface Member {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  status: MemberStatus;
  hiredAt: string;
  skills: string[];
  avatarInitials: string;
  avatarColor: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemberWorkload {
  memberId: string;
  name: string;
  avatarInitials: string;
  avatarColor: string;
  workloadPct: number;
}

export interface CreateMemberDto {
  name: string;
  email: string;
  role: MemberRole;
  hiredAt: string;
  skills?: string[];
  avatarColor?: string;
}

export interface UpdateMemberDto {
  name?: string;
  email?: string;
  role?: MemberRole;
  status?: MemberStatus;
  skills?: string[];
}
