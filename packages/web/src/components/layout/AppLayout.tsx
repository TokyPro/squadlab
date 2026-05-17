import { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { AiWidget } from '../ai/AiWidget';

const VIEW_META: Record<string, { title: string; sub: string; icon: string }> = {
  dashboard:      { title: 'Dashboard',             sub: `Semaine ${getWeekNumber(new Date())} · ${new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`, icon: '⊞' },
  projets:        { title: 'Projets',               sub: '5 projets · 3 en cours · 1 bloqué', icon: '▤' },
  'proj-detail':  { title: 'Détail projet',         sub: '', icon: '◧' },
  equipe:         { title: 'Équipe',                sub: '5 membres actifs', icon: '◉' },
  'membre-detail':{ title: 'Profil membre',         sub: '', icon: '◎' },
  planning:       { title: 'Planning Gantt',        sub: 'Vue interactive · phases · jalons', icon: '▦' },
  rapports:       { title: 'Rapports PDF',          sub: 'Hebdomadaires · automatisés · résumé IA', icon: '▨' },
  ia:             { title: 'Agent IA',              sub: 'Claude · SELECT ONLY · 24/7 · < 10 sec', icon: '◈' },
  aide:           { title: 'Aide & Documentation', sub: 'Guide · Stack · Support', icon: '◌' },
  settings:       { title: 'Paramètres',           sub: 'Préférences · notifications · rapports', icon: '◎' },
};

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

interface Props {
  view: string;
  onNav: (id: string) => void;
  children: React.ReactNode;
  topbarActions?: React.ReactNode;
}

export function AppLayout({ view, onNav, children, topbarActions }: Props) {
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('sl-sidebar-collapsed') === 'true';
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('sl-theme') as 'light' | 'dark') ?? 'dark';
  });

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('sl-theme', next);
  }

  function handleToggle() {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem('sl-sidebar-collapsed', String(next));
  }

  const meta = VIEW_META[view] ?? { title: view, sub: '', icon: '◇' };

  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      overflow: 'hidden',
      position: 'relative',
    }}>
      {/* ── Sidebar */}
      {!isMobile && (
        <Sidebar
          activeView={view}
          onNav={onNav}
          collapsed={collapsed}
          onToggle={handleToggle}
          mobileOpen={false}
          onMobileClose={() => {}}
          isMobile={false}
        />
      )}
      {isMobile && (
        <Sidebar
          activeView={view}
          onNav={onNav}
          collapsed={false}
          onToggle={() => {}}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
          isMobile={true}
        />
      )}

      {/* ── Main content */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        height: '100%',
      }}>
        {/* ── Topbar */}
        <header style={{
          position: 'sticky', top: 0, zIndex: 10,
          height: 'var(--topbar-h)',
          background: 'var(--glass-bg)',
          backdropFilter: 'var(--glass-blur)',
          WebkitBackdropFilter: 'var(--glass-blur)',
          borderBottom: '1px solid var(--glass-border)',
          padding: '0 20px',
          display: 'flex', alignItems: 'center', gap: 12,
          flexShrink: 0,
        }}>
          {/* Mobile hamburger */}
          {isMobile && (
            <button
              onClick={() => setMobileOpen(true)}
              style={{
                width: 34, height: 34, flexShrink: 0,
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: 9, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--muted)',
              }}
              aria-label="Ouvrir le menu"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
                <path d="M2 4h12M2 8h12M2 12h12" />
              </svg>
            </button>
          )}

          {/* Title */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'baseline', gap: 10, minWidth: 0, overflow: 'hidden' }}>
            <h1 style={{ fontSize: 15, fontWeight: 800, letterSpacing: '-0.03em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {meta.title}
            </h1>
            {meta.sub && (
              <span style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--mono)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {meta.sub}
              </span>
            )}
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {topbarActions}

            <button
              className="btn btn-ghost"
              onClick={() => onNav('ia')}
              style={{ fontSize: 11.5, gap: 5 }}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
                <circle cx="8" cy="8" r="6" /><path d="M6 8h4M8 6v4" />
              </svg>
              Agent IA
            </button>

            <button
              className="btn btn-primary"
              onClick={() => onNav('projets')}
              style={{ fontSize: 11.5 }}
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
                <path d="M8 3v10M3 8h10" />
              </svg>
              Nouveau
            </button>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
              style={{
                width: 34, height: 34,
                borderRadius: 9,
                border: '1px solid var(--glass-border)',
                background: 'var(--glass-bg)',
                backdropFilter: 'var(--glass-blur-sm)',
                WebkitBackdropFilter: 'var(--glass-blur-sm)',
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--muted)', fontSize: 14,
                transition: 'var(--transition-fast)',
              }}
            >
              {theme === 'dark' ? (
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
                  <circle cx="8" cy="8" r="3.5"/><path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3.05 3.05l1.06 1.06M11.89 11.89l1.06 1.06M11.89 4.11l1.06-1.06M3.05 12.95l1.06-1.06"/>
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
                  <path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a6 6 0 1 0 7 7z"/>
                </svg>
              )}
            </button>
          </div>
        </header>

        {/* ── Page content */}
        <main style={{ padding: 22, flex: 1 }}>
          {children}
        </main>
      </div>

      <AiWidget />
    </div>
  );
}
