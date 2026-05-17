import { useAuth } from '../../lib/auth';

interface NavItem {
  id: string;
  label: string;
  badge?: string;
  badgeVariant?: 'green' | 'red';
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard',      icon: 'grid' },
  { id: 'projets',   label: 'Projets',         icon: 'list',     badge: '5',   badgeVariant: 'green' },
  { id: 'equipe',    label: 'Équipe',           icon: 'users',    badge: '5',   badgeVariant: 'green' },
  { id: 'planning',  label: 'Planning Gantt',   icon: 'calendar' },
  { id: 'rapports',  label: 'Rapports PDF',     icon: 'file',     badge: '3',   badgeVariant: 'red' },
];

const TOOL_ITEMS: NavItem[] = [
  { id: 'ia',       label: 'Agent IA',      icon: 'ai',       badge: '24/7', badgeVariant: 'green' },
  { id: 'aide',     label: 'Aide & Docs',   icon: 'help' },
  { id: 'settings', label: 'Paramètres',    icon: 'settings' },
];

const ICON_PATHS: Record<string, string> = {
  grid:     'M2 3h5v5H2zm7 0h5v5H9zM2 10h5v5H2zm7 0h5v5H9z',
  list:     'M3 5h10M3 8.5h10M3 12h7',
  users:    'M8 5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM2.5 15a5.5 5.5 0 0 1 11 0M13 4a1.5 1.5 0 1 1 0 3M15.5 12a3 3 0 0 0-2.5-1',
  calendar: 'M2 4h12a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM5 2v3M11 2v3M1 8h14',
  file:     'M3 2h7l3 3v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM10 2v3h3M5 8h6M5 11h4',
  ai:       'M6 6h4M8 4v4M3 12a5 5 0 0 1 10 0M5 14l1-1.5M11 14l-1-1.5',
  help:     'M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2zM8 6.5a1.5 1.5 0 0 1 1.5 1.5c0 1-1.5 1.5-1.5 2.5M8 12h.01',
  settings: 'M8 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.5 1.5M11.5 11.5 13 13M11.5 4.5 13 3M3 13l1.5-1.5',
};

function NavIcon({ name, size = 16 }: { name: string; size?: number }) {
  return (
    <svg
      width={size} height={size}
      viewBox="0 0 16 16" fill="none"
      stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      <path d={ICON_PATHS[name] ?? ''} />
    </svg>
  );
}

interface Props {
  activeView: string;
  onNav: (id: string) => void;
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
  isMobile?: boolean;
}

export function Sidebar({ activeView, onNav, collapsed, onToggle, mobileOpen, onMobileClose, isMobile = false }: Props) {
  const { user, logout } = useAuth();
  const allNavKeys = [...NAV_ITEMS, ...TOOL_ITEMS].map((i) => i.id);

  function handleNav(id: string) {
    onNav(id);
    onMobileClose();
  }

  function NavItemEl({ item }: { item: NavItem }) {
    const isActive = activeView === item.id || (!allNavKeys.includes(activeView) && item.id === 'dashboard');
    return (
      <div
        title={collapsed ? item.label : undefined}
        onClick={() => handleNav(item.id)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: collapsed ? 0 : 10,
          padding: collapsed ? '10px 0' : '9px 10px',
          justifyContent: collapsed ? 'center' : 'flex-start',
          borderRadius: 10,
          cursor: 'pointer',
          color: isActive ? 'var(--accent)' : 'var(--muted)',
          background: isActive
            ? 'var(--accent-bg)'
            : 'transparent',
          fontSize: '13px',
          fontWeight: 500,
          transition: 'all 0.15s ease',
          userSelect: 'none',
          position: 'relative',
          boxShadow: isActive ? `inset 0 0 0 1px oklch(72% 0.20 145 / 0.25)` : 'none',
        }}
        onMouseEnter={(e) => {
          if (!isActive) (e.currentTarget as HTMLElement).style.background = 'var(--glass-bg-hover)';
        }}
        onMouseLeave={(e) => {
          if (!isActive) (e.currentTarget as HTMLElement).style.background = 'transparent';
        }}
      >
        {/* Active indicator glow */}
        {isActive && (
          <div style={{
            position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)',
            width: 3, height: '60%', borderRadius: '0 3px 3px 0',
            background: 'var(--accent)',
            boxShadow: '0 0 10px var(--accent-glow)',
          }} />
        )}
        <NavIcon name={item.icon} />
        {!collapsed && (
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {item.label}
          </span>
        )}
        {!collapsed && item.badge && (
          <span style={{
            fontSize: 10, fontFamily: 'var(--mono)', fontWeight: 700,
            background: item.badgeVariant === 'green' ? 'var(--accent-bg)' : 'var(--danger-bg)',
            color: item.badgeVariant === 'green' ? 'var(--accent)' : 'var(--danger)',
            border: `1px solid ${item.badgeVariant === 'green' ? 'oklch(72% 0.20 145 / 0.25)' : 'oklch(68% 0.22 25 / 0.25)'}`,
            padding: '1px 6px', borderRadius: 10,
          }}>
            {item.badge}
          </span>
        )}
        {/* Collapsed badge dot */}
        {collapsed && item.badge && (
          <div style={{
            position: 'absolute', top: 6, right: 6,
            width: 7, height: 7, borderRadius: '50%',
            background: item.badgeVariant === 'green' ? 'var(--accent)' : 'var(--danger)',
            boxShadow: `0 0 8px ${item.badgeVariant === 'green' ? 'var(--accent-glow)' : 'var(--danger-glow)'}`,
          }} />
        )}
      </div>
    );
  }

  const sidebarStyle: React.CSSProperties = {
    width: collapsed ? 'var(--sidebar-collapsed-w)' : 'var(--sidebar-w)',
    background: 'var(--glass-bg)',
    backdropFilter: 'var(--glass-blur)',
    WebkitBackdropFilter: 'var(--glass-blur)',
    borderRight: '1px solid var(--glass-border)',
    display: 'flex',
    flexDirection: 'column',
    flexShrink: 0,
    overflowY: 'auto',
    overflowX: 'hidden',
    transition: 'width 0.28s cubic-bezier(0.4, 0, 0.2, 1), transform 0.28s cubic-bezier(0.4, 0, 0.2, 1)',
    height: '100%',
  };

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={onMobileClose}
          style={{
            position: 'fixed', inset: 0, zIndex: 199,
            background: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            animation: 'fadeIn 0.2s ease',
          }}
        />
      )}

      <aside
        style={{
          ...sidebarStyle,
          ...(isMobile ? {
            position: 'fixed', left: 0, top: 0, bottom: 0, zIndex: 200,
            transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)',
            width: 'var(--sidebar-w)',
            boxShadow: mobileOpen ? 'var(--glass-shadow)' : 'none',
          } : {}),
        }}
      >
        {/* ── Logo + Toggle */}
        <div style={{
          padding: collapsed ? '16px 0' : '16px 14px',
          borderBottom: '1px solid var(--glass-border)',
          display: 'flex', alignItems: 'center',
          gap: collapsed ? 0 : 10,
          justifyContent: collapsed ? 'center' : 'space-between',
          flexShrink: 0,
        }}>
          <div style={{
            display: 'flex', alignItems: 'center',
            gap: collapsed ? 0 : 10, overflow: 'hidden',
          }}>
            {/* Logo mark */}
            <div style={{
              width: 32, height: 32, flexShrink: 0,
              background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
              borderRadius: 9,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 800, color: '#fff',
              fontFamily: 'var(--mono)', letterSpacing: '-.03em',
              boxShadow: '0 4px 14px var(--accent-glow)',
            }}>
              SL
            </div>
            {!collapsed && (
              <div style={{ overflow: 'hidden' }}>
                <div style={{ fontSize: 13.5, fontWeight: 800, letterSpacing: '-.03em', whiteSpace: 'nowrap' }}>Squad Lab</div>
                <div style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'var(--mono)', whiteSpace: 'nowrap' }}>
                  v1.0 · {user?.role ?? 'Manager'}
                </div>
              </div>
            )}
          </div>

          {/* Toggle button (desktop only) */}
          {!collapsed && (
            <button
              onClick={onToggle}
              title="Réduire le menu"
              style={{
                width: 26, height: 26, flexShrink: 0,
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: 7, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--muted)',
                transition: 'var(--transition-fast)',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
                <path d="M11 4L7 8l4 4M5 2v12" />
              </svg>
            </button>
          )}
        </div>

        {/* Toggle button when collapsed */}
        {collapsed && (
          <button
            onClick={onToggle}
            title="Ouvrir le menu"
            style={{
              margin: '10px auto', display: 'flex',
              width: 36, height: 36,
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              borderRadius: 9, cursor: 'pointer',
              alignItems: 'center', justifyContent: 'center',
              color: 'var(--muted)',
              transition: 'var(--transition-fast)',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
              <path d="M5 4l4 4-4 4M11 2v12" />
            </svg>
          </button>
        )}

        {/* ── Nav principal */}
        <div style={{ padding: collapsed ? '8px 6px' : '10px 10px 4px', flex: '0 0 auto' }}>
          {!collapsed && (
            <div style={{
              fontSize: 9.5, fontWeight: 700, color: 'var(--muted)',
              textTransform: 'uppercase', letterSpacing: '.1em',
              padding: '0 6px 7px', fontFamily: 'var(--mono)',
            }}>
              Principal
            </div>
          )}
          {collapsed && <div style={{ height: 4 }} />}
          {NAV_ITEMS.map((item) => <NavItemEl key={item.id} item={item} />)}
        </div>

        {/* Divider */}
        <div style={{ margin: collapsed ? '6px 10px' : '6px 14px', height: 1, background: 'var(--glass-border)' }} />

        {/* ── Outils */}
        <div style={{ padding: collapsed ? '4px 6px' : '4px 10px 4px', flex: '0 0 auto' }}>
          {!collapsed && (
            <div style={{
              fontSize: 9.5, fontWeight: 700, color: 'var(--muted)',
              textTransform: 'uppercase', letterSpacing: '.1em',
              padding: '0 6px 7px', fontFamily: 'var(--mono)',
            }}>
              Outils
            </div>
          )}
          {TOOL_ITEMS.map((item) => <NavItemEl key={item.id} item={item} />)}
        </div>

        {/* ── User footer */}
        <div style={{
          marginTop: 'auto',
          padding: collapsed ? '12px 6px' : '12px 10px',
          borderTop: '1px solid var(--glass-border)',
          display: 'flex', alignItems: 'center',
          gap: collapsed ? 0 : 9,
          justifyContent: collapsed ? 'center' : 'flex-start',
          flexShrink: 0,
        }}>
          <div
            className="av"
            style={{ background: user?.avatarColor ?? 'var(--accent2)' }}
          >
            {user?.avatarInitials ?? 'JD'}
          </div>
          {!collapsed && (
            <>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.name ?? 'Jean Dupont'}
                </div>
                <div style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>
                  {user?.role ?? 'Manager'}
                </div>
              </div>
              <button
                onClick={() => logout()}
                title="Déconnexion"
                style={{
                  width: 28, height: 28, borderRadius: 7,
                  border: '1px solid var(--glass-border)',
                  background: 'var(--glass-bg)', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'var(--muted)', flexShrink: 0,
                  transition: 'var(--transition-fast)',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--danger)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--danger)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--muted)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--glass-border)'; }}
              >
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
                  <path d="M6 8h8M11 5l3 3-3 3M8 4V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-1" />
                </svg>
              </button>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
