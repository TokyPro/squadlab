import { MemberRole } from './member';

export interface TokenPayload {
  sub: string;
  email: string;
  role: MemberRole;
  iat?: number;
  exp?: number;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: MemberRole;
    avatarInitials: string;
    avatarColor: string;
  };
}

export interface RefreshDto {
  refreshToken: string;
}
