import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { ExportPdfButton } from '../components/ui/ExportPdfButton';

interface Kpis {
  activeMembers: number; maxMembers: number;
  activeProjects: number; deliveredProjects: number; delayedProjects: number;
  activeTasks: number; completedTasksThisWeek: number; criticalAlerts: number;
}
interface Workload { memberId: string; name: string; avatarInitials: string; avatarColor: string; workloadPct: number; }
interface GanttItem { id: string; name: string; status: string; progressPct: number; lead: { avatarColor: string }; }
interface Alert { id: string; type: 'danger' | 'warn' | 'info'; title: string; message: string; }

function workloadColor(pct: number): string {
  if (pct >= 90) return 'oklch(48% 0.18 22)';
  if (pct >= 75) return 'oklch(60% 0.15 55)';
  if (pct >= 50) return 'oklch(62% 0.15 145)';
  return 'oklch(75% 0.12 145)';
}

function ganttBarColor(status: string): string {
  if (status === 'BLOCKED') return 'var(--danger)';
  if (status === 'DELIVERED') return 'var(--accent)';
  if (status === 'PLANNING') return 'var(--muted)';
  return 'var(--accent2)';
}

export function DashboardView({ onNav }: { onNav: (id: string, entityId?: string) => void }) {
  const { data: kpisData } = useQuery<{ data: Kpis }>({
    queryKey: ['dashboard', 'kpis'],
    queryFn: () => api.get('/dashboard/kpis').then((r) => r.data),
    refetchInterval: 30_000,
  });
  const { data: workloadData } = useQuery<{ data: Workload[] }>({
    queryKey: ['dashboard', 'workload'],
    queryFn: () => api.get('/dashboard/workload').then((r) => r.data),
  });
  const { data: ganttData } = useQuery<{ data: GanttItem[] }>({
    queryKey: ['dashboard', 'gantt'],
    queryFn: () => api.get('/dashboard/gantt-summary').then((r) => r.data),
  });
  const { data: alertsData } = useQuery<{ data: Alert[] }>({
    queryKey: ['dashboard', 'alerts'],
    queryFn: () => api.get('/dashboard/alerts').then((r) => r.data),
    refetchInterval: 60_000,
  });

  const kpis = kpisData?.data;
  const workload = workloadData?.data ?? [];
  const ganttItems = ganttData?.data ?? [];
  const alerts = alertsData?.data ?? [];

  return (
    <>
      {/* Header */}
      <div className="section-hd" style={{ marginBottom: 16 }}>
        <div className="section-title">Tableau de bord</div>
        <ExportPdfButton url="/exports/dashboard.pdf" filename="squad-lab-dashboard.pdf" size="sm" />
      </div>

      {/* KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card" style={{ '--c': 'var(--accent2)' } as React.CSSProperties}>
          <div className="kpi-label">Membres actifs</div>
          <div className="kpi-value">{kpis?.activeMembers ?? '—'}</div>
          <div className="kpi-delta">sur <strong>{kpis?.maxMembers ?? 10}</strong> max</div>
        </div>
        <div className="kpi-card" style={{ '--c': 'var(--accent)' } as React.CSSProperties}>
          <div className="kpi-label">Projets en cours</div>
          <div className="kpi-value">{kpis?.activeProjects ?? '—'}</div>
          <div className="kpi-delta">
            <span className="up">{kpis?.deliveredProjects ?? 0} livrés</span> · <span className="dn">{kpis?.delayedProjects ?? 0} retardés</span>
          </div>
        </div>
        <div className="kpi-card" style={{ '--c': 'var(--warn)' } as React.CSSProperties}>
          <div className="kpi-label">Tâches actives</div>
          <div className="kpi-value">{kpis?.activeTasks ?? '—'}</div>
          <div className="kpi-delta"><span className="up">{kpis?.completedTasksThisWeek ?? 0} complétées</span> cette semaine</div>
        </div>
        <div className="kpi-card" style={{ '--c': 'var(--danger)' } as React.CSSProperties}>
          <div className="kpi-label">Alertes critiques</div>
          <div className="kpi-value">{kpis?.criticalAlerts ?? '—'}</div>
          <div className="kpi-delta"><span className="dn">jalons critiques en retard</span></div>
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div className="section-hd"><div className="section-title">⚠ Alertes actives</div></div>
          {alerts.map((a) => (
            <div key={a.id} className={`alert ${a.type}`}>
              <span style={{ flexShrink: 0, marginTop: .5 }}>
                {a.type === 'danger' ? '🔴' : a.type === 'warn' ? '🟡' : '🔵'}
              </span>
              <div><strong>{a.title}</strong> — {a.message}</div>
            </div>
          ))}
        </div>
      )}

      {/* Gantt + Workload */}
      <div className="grid-2-3">
        <div className="card">
          <div className="card-title">Progression projets — Gantt synthétique</div>
          {ganttItems.map((p) => (
            <div key={p.id} className="gantt-mini-row">
              <div className="gantt-mini-lbl">{p.name}</div>
              <div className="gantt-mini-track">
                <div
                  className="gantt-mini-bar"
                  style={{ left: 0, width: `${p.progressPct}%`, background: ganttBarColor(p.status) }}
                >
                  {p.progressPct}%
                </div>
              </div>
              <div className="gantt-mini-pct mono">{p.progressPct}%</div>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card-title">Carte de charge — membres</div>
          <div style={{ fontSize: 9, fontFamily: 'var(--mono)', color: 'var(--muted)', marginBottom: 8, display: 'flex', gap: 8 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><span style={{ width: 10, height: 10, background: 'oklch(75% 0.12 145)', borderRadius: 2, display: 'inline-block' }} />Faible</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><span style={{ width: 10, height: 10, background: 'oklch(58% 0.16 145)', borderRadius: 2, display: 'inline-block' }} />Normal</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><span style={{ width: 10, height: 10, background: 'oklch(48% 0.18 22)', borderRadius: 2, display: 'inline-block' }} />Surchargé</span>
          </div>
          <div className="heatmap-grid">
            {workload.map((w) => (
              <div key={w.memberId} className="heatmap-row">
                <div className="heatmap-label">{w.name.split(' ')[0]} {w.name.split(' ')[1]?.[0]}.</div>
                <div className="hm-cell" style={{ background: workloadColor(w.workloadPct) }}>{w.workloadPct}%</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent projects table */}
      <div className="section-hd">
        <div className="section-title">Projets récents</div>
        <span onClick={() => onNav('projets')} style={{ fontSize: 11, color: 'var(--accent)', cursor: 'pointer', fontFamily: 'var(--mono)' }}>Voir tous →</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Projet</th><th>Statut</th><th>Avancement</th><th>Échéance</th></tr>
          </thead>
          <tbody>
            {ganttItems.map((p) => (
              <tr key={p.id} onClick={() => onNav('proj-detail', p.id)}>
                <td style={{ fontWeight: 600 }}>{p.name}</td>
                <td>
                  <span className={`pill ${p.status === 'BLOCKED' ? 'pill-red' : p.status === 'DELIVERED' ? 'pill-green' : p.status === 'PLANNING' ? 'pill-muted' : 'pill-blue'}`}>
                    {p.status === 'IN_PROGRESS' ? 'En cours' : p.status === 'BLOCKED' ? 'Bloquée' : p.status === 'DELIVERED' ? 'Livré' : 'Planification'}
                  </span>
                </td>
                <td style={{ width: 160 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="bar" style={{ flex: 1 }}>
                      <div className="bar-fill" style={{ width: `${p.progressPct}%`, background: ganttBarColor(p.status) }} />
                    </div>
                    <span className="mono" style={{ fontSize: 11, width: 30, textAlign: 'right' }}>{p.progressPct}%</span>
                  </div>
                </td>
                <td className="mono" style={{ fontSize: 11 }}>—</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
