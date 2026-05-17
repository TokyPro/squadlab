import type { ReactNode } from 'react';
import { useAuth } from '../lib/auth';

const ROLE_LABELS: Record<string, string> = {
  MANAGER: 'Manager', TEAM_LEAD: 'Tech Lead', MEMBER: 'Développeur',
};

function ThemeToggle() {
  const current = document.documentElement.getAttribute('data-theme') ?? 'light';

  function setTheme(theme: string) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sl-theme', theme);
    window.dispatchEvent(new Event('theme-change'));
  }

  return (
    <div style={{ display: 'flex', gap: 8 }}>
      {(['light', 'dark'] as const).map((t) => (
        <button
          key={t}
          className={current === t ? 'btn btn-primary' : 'btn btn-ghost'}
          style={{ fontSize: 12 }}
          onClick={() => setTheme(t)}
        >
          {t === 'light' ? '☀️ Clair' : '🌙 Sombre'}
        </button>
      ))}
    </div>
  );
}

function SettingRow({ label, description, children }: { label: string; description?: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px solid var(--border)', gap: 16 }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600 }}>{label}</div>
        {description && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{description}</div>}
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  );
}

export function SettingsView() {
  const { user } = useAuth();

  return (
    <>
      <div className="section-hd" style={{ marginBottom: 24 }}>
        <div className="section-title">Paramètres</div>
      </div>

      {/* Profile */}
      <div className="section-hd" style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '.06em' }}>Profil</div>
      </div>
      <div className="card" style={{ marginBottom: 20 }}>
        <SettingRow label="Utilisateur connecté" description={user?.email}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="av" style={{ background: 'var(--accent2)', fontSize: 9 }}>
              {user?.name?.split(' ').map((p) => p[0]).join('').toUpperCase().slice(0, 2)}
            </div>
            <span style={{ fontSize: 12, fontWeight: 600 }}>{user?.name}</span>
          </div>
        </SettingRow>
        <SettingRow label="Rôle" description="Détermine les permissions dans l'application">
          <span className={`pill ${user?.role === 'MANAGER' ? 'pill-green' : user?.role === 'TEAM_LEAD' ? 'pill-blue' : 'pill-muted'}`}>
            {ROLE_LABELS[user?.role ?? ''] ?? user?.role}
          </span>
        </SettingRow>
        <div style={{ paddingTop: 14 }}>
          <SettingRow label="Identifiants de démonstration" description="Comptes disponibles pour tester l'application">
            <div style={{ fontSize: 11, fontFamily: 'var(--mono)', color: 'var(--muted)', textAlign: 'right', lineHeight: 1.8 }}>
              <div>jean.manager@squadlab.dev · password123</div>
              <div>alice.dupont@squadlab.dev · password123</div>
            </div>
          </SettingRow>
        </div>
      </div>

      {/* Appearance */}
      <div className="section-hd" style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '.06em' }}>Apparence</div>
      </div>
      <div className="card" style={{ marginBottom: 20 }}>
        <SettingRow label="Thème" description="Choisissez entre le thème clair et sombre">
          <ThemeToggle />
        </SettingRow>
      </div>

      {/* API & Tech */}
      <div className="section-hd" style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '.06em' }}>Système</div>
      </div>
      <div className="card" style={{ marginBottom: 20 }}>
        <SettingRow label="IA intégrée" description="Modèle utilisé pour les rapports et l'assistant">
          <span className="pill pill-green">claude-sonnet-4-6</span>
        </SettingRow>
        <SettingRow label="Mode sécurisé" description="L'IA n'effectue que des lectures (SELECT ONLY)">
          <span className="pill pill-green">Activé</span>
        </SettingRow>
        <SettingRow label="Cache Redis" description="Mise en cache des réponses IA (TTL 5 minutes)">
          <span className="pill pill-blue">5 min TTL</span>
        </SettingRow>
        <SettingRow label="Rapport hebdomadaire" description="Génération automatique chaque lundi à 08h00 (Paris)">
          <span className="pill pill-blue">Lun. 08:00 CET</span>
        </SettingRow>
      </div>

      {/* Stack */}
      <div className="section-hd" style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '.06em' }}>Stack technique</div>
      </div>
      <div className="card">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            ['Backend', 'Node.js 22 · Express 5 · Prisma 6'],
            ['Base de données', 'PostgreSQL 14 · Redis 7'],
            ['Frontend', 'React 19 · Vite · TanStack Query'],
            ['Auth', 'JWT · Refresh tokens · RBAC'],
            ['IA', 'Anthropic Claude API · SSE streaming'],
            ['Déploiement', 'Docker · nginx · pnpm workspaces'],
          ].map(([label, value]) => (
            <div key={label}>
              <div style={{ fontSize: 10, fontFamily: 'var(--mono)', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 3 }}>{label}</div>
              <div style={{ fontSize: 12, fontFamily: 'var(--mono)' }}>{value}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
