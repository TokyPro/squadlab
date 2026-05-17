import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { api } from './api';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'MANAGER' | 'TEAM_LEAD' | 'MEMBER';
  avatarInitials: string;
  avatarColor: string;
}

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('sl-access-token');
    if (token) {
      api
        .get<{ success: true; data: User }>('/auth/me')
        .then((r) => setUser(r.data.data))
        .catch(() => {
          localStorage.removeItem('sl-access-token');
          localStorage.removeItem('sl-refresh-token');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  async function login(email: string, password: string) {
    const { data } = await api.post<{
      success: true;
      data: { accessToken: string; refreshToken: string; user: User };
    }>('/auth/login', { email, password });
    localStorage.setItem('sl-access-token', data.data.accessToken);
    localStorage.setItem('sl-refresh-token', data.data.refreshToken);
    setUser(data.data.user);
  }

  async function logout() {
    await api.post('/auth/logout').catch(() => {});
    localStorage.removeItem('sl-access-token');
    localStorage.removeItem('sl-refresh-token');
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
