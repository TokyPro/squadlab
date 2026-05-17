import { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './lib/auth';
import { AppLayout } from './components/layout/AppLayout';
import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';
import { ProjectsView } from './views/ProjectsView';
import { ProjectDetailView } from './views/ProjectDetailView';
import { TeamView } from './views/TeamView';
import { MemberDetailView } from './views/MemberDetailView';
import { AiView } from './views/AiView';
import { PlanningView } from './views/PlanningView';
import { ReportsView } from './views/ReportsView';
import { SettingsView } from './views/SettingsView';
import { PlaceholderView } from './views/PlaceholderView';
import './styles/global.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function AppInner() {
  const { user, loading } = useAuth();
  const [view, setView] = useState<string>(() => localStorage.getItem('sl-view') ?? 'dashboard');
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const saved = localStorage.getItem('sl-theme') ?? 'dark';
    document.documentElement.setAttribute('data-theme', saved);
  }, []);

  function onNav(id: string, entityId?: string) {
    setView(id);
    setSelectedId(entityId);
    localStorage.setItem('sl-view', id);
    window.scrollTo(0, 0);
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', color: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 13 }}>
        Chargement...
      </div>
    );
  }

  if (!user) return <LoginView />;

  function renderView() {
    switch (view) {
      case 'dashboard':     return <DashboardView onNav={onNav} />;
      case 'projets':       return <ProjectsView onNav={onNav} />;
      case 'proj-detail':   return selectedId ? <ProjectDetailView projectId={selectedId} onNav={onNav} /> : <ProjectsView onNav={onNav} />;
      case 'equipe':        return <TeamView onNav={onNav} />;
      case 'membre-detail': return selectedId ? <MemberDetailView memberId={selectedId} onNav={onNav} /> : <TeamView onNav={onNav} />;
      case 'planning':      return <PlanningView />;
      case 'rapports':      return <ReportsView />;
      case 'ia':            return <AiView />;
      case 'aide':          return <PlaceholderView name="Aide & Documentation" />;
      case 'settings':      return <SettingsView />;
      default:              return <DashboardView onNav={onNav} />;
    }
  }

  return (
    <AppLayout view={view} onNav={onNav}>
      {renderView()}
    </AppLayout>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppInner />
      </AuthProvider>
    </QueryClientProvider>
  );
}
