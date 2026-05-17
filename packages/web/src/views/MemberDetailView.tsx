import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { MemberFormModal } from '../components/ui/MemberFormModal';

interface WeeklyData {
  id: string;
  weekNumber: number;
  year: number;
  hoursWorked: number;
  tasksCompleted: number;
  bugsResolved: number;
  workloadPct: number;
  notes: string;
}

interface MemberDetail {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  hiredAt: string;
  skills: string[];
  avatarInitials: string;
  avatarColor: string;
  allocations: Array<{
    id: string;
    allocationPct: number;
    project: { id: string; name: string; status: string; progressPct: number };
  }>;
  weeklyData: WeeklyData[];
}

const ROLE_LABELS: Record<string, string> = {
  MANAGER: 'Manager', TEAM_LEAD: 'Tech Lead', MEMBER: 'Développeur',
};
const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Actif', INACTIVE: 'Inactif', LEAVE: 'Congé',
};
const PROJECT_STATUS_PILL: Record<string, string> = {
  IN_PROGRESS: 'pill-blue', PLANNING: 'pill-muted', BLOCKED: 'pill-red',
  DELIVERED: 'pill-green', CANCELLED: 'pill-muted',
};
const PROJECT_STATUS_LABELS: Record<string, string> = {
  IN_PROGRESS: 'En cours', PLANNING: 'Planification', BLOCKED: 'Bloquée',
  DELIVERED: 'Livré', CANCELLED: 'Annulé',
};

function workloadColor(pct: number): string {
  if (pct >= 90) return 'var(--danger)';
  if (pct >= 75) return 'var(--warn)';
  if (pct >= 50) return 'var(--accent2)';
  return 'var(--accent)';
}

interface Props {
  memberId: string;
  onNav: (id: string, entityId?: string) => void;
}

export function MemberDetailView({ memberId, onNav }: Props) {
  const [showEdit, setShowEdit] = useState(false);

  const { data, isLoading, error } = useQuery<{ data: MemberDetail }>({
    queryKey: ['members', memberId],
    queryFn: () => api.get(`/members/${memberId}`).then((r) => r.data),
  });

  if (isLoading) {
    return <div style={{ color: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 12, padding: 40, textAlign: 'center' }}>Chargement...</div>;
  }
  if (error || !data?.data) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <div style={{ color: 'var(--danger)', marginBottom: 12 }}>Membre introuvable.</div>
        <button className="btn btn-ghost" onClick={() => onNav('equipe')}>← Retour à l'équipe</button>
      </div>
    );
  }

  const m = data.data;
  const recent = m.weeklyData.slice(0, 6).reverse();
  const latestWorkload = m.weeklyData[0]?.workloadPct ?? 0;

  const totalHours = m.weeklyData.reduce((s, d) => s + d.hoursWorked, 0);
  const totalTasks = m.weeklyData.reduce((s, d) => s + d.tasksCompleted, 0);
  const avgWorkload = m.weeklyData.length
    ? Math.round(m.weeklyData.reduce((s, d) => s + d.workloadPct, 0) / m.weeklyData.length)
    : 0;

  return (
    <>
      {showEdit && (
        <MemberFormModal member={m} onClose={() => setShowEdit(false)} />
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <button className="btn btn-ghost" style={{ fontSize: 11 }} onClick={() => onNav('equipe')}>
          ← Équipe
        </button>
        <button className="btn btn-primary" style={{ fontSize: 11 }} onClick={() => setShowEdit(true)}>
          Modifier le profil
        </button>
      </div>

      {/* Profile header */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 18, flexWrap: 'wrap' }}>
          <div className="av av-xl" style={{ background: m.avatarColor, width: 64, height: 64, fontSize: 22, flexShrink: 0 }}>
            {m.avatarInitials}
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>{m.name}</h2>
              <span className={m.status === 'ACTIVE' ? 'pill pill-green' : m.status === 'LEAVE' ? 'pill pill-orange' : 'pill pill-muted'}>
                {STATUS_LABELS[m.status] ?? m.status}
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'var(--mono)', marginBottom: 8 }}>
              {ROLE_LABELS[m.role] ?? m.role} · {m.email}
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--mono)', marginBottom: 10 }}>
              Depuis le {new Date(m.hiredAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
            </div>
            <div>
              {m.skills.map((s) => (
                <span key={s} className="skill-tag">{s}</span>
              ))}
            </div>
          </div>

          {/* Workload gauge */}
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div style={{ fontSize: 10, fontFamily: 'var(--mono)', color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '.05em' }}>Charge actuelle</div>
            <div style={{ fontSize: 36, fontWeight: 800, fontFamily: 'var(--mono)', color: workloadColor(latestWorkload), lineHeight: 1 }}>
              {latestWorkload}%
            </div>
            <div className="bar" style={{ width: 100, marginTop: 6, marginLeft: 'auto' }}>
              <div className="bar-fill" style={{ width: `${latestWorkload}%`, background: workloadColor(latestWorkload) }} />
            </div>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 20 }}>
        <div className="kpi-card" style={{ '--c': 'var(--accent2)' } as React.CSSProperties}>
          <div className="kpi-label">Heures (8 sem.)</div>
          <div className="kpi-value" style={{ fontSize: 22 }}>{totalHours.toFixed(0)}</div>
          <div className="kpi-delta">heures travaillées</div>
        </div>
        <div className="kpi-card" style={{ '--c': 'var(--accent)' } as React.CSSProperties}>
          <div className="kpi-label">Tâches (8 sem.)</div>
          <div className="kpi-value" style={{ fontSize: 22 }}>{totalTasks}</div>
          <div className="kpi-delta">tâches complétées</div>
        </div>
        <div className="kpi-card" style={{ '--c': avgWorkload >= 75 ? 'var(--warn)' : 'var(--accent)' } as React.CSSProperties}>
          <div className="kpi-label">Charge moy.</div>
          <div className="kpi-value" style={{ fontSize: 22 }}>{avgWorkload}%</div>
          <div className="kpi-delta">sur 8 semaines</div>
        </div>
      </div>

      <div className="grid-2">
        {/* Workload history */}
        <div>
          <div className="section-hd" style={{ marginBottom: 10 }}>
            <div className="section-title">Historique de charge</div>
          </div>
          <div className="card">
            {recent.length === 0 ? (
              <div style={{ color: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 11 }}>Aucune donnée</div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 80, marginBottom: 8 }}>
                  {recent.map((d) => (
                    <div key={d.id} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                      <div style={{ fontSize: 8, fontFamily: 'var(--mono)', color: 'var(--muted)' }}>{d.workloadPct}%</div>
                      <div
                        style={{
                          width: '100%', height: `${(d.workloadPct / 100) * 56}px`,
                          background: workloadColor(d.workloadPct), borderRadius: 3, minHeight: 2,
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {recent.map((d) => (
                    <div key={d.id} style={{ flex: 1, textAlign: 'center', fontSize: 8, fontFamily: 'var(--mono)', color: 'var(--muted)' }}>
                      S{d.weekNumber}
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                  {m.weeklyData.slice(0, 4).map((d) => (
                    <div key={d.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7, fontSize: 11 }}>
                      <span className="mono" style={{ color: 'var(--muted)', flexShrink: 0, width: 50 }}>S{d.weekNumber}/{d.year.toString().slice(-2)}</span>
                      <div className="bar" style={{ flex: 1, marginLeft: 8, marginRight: 8 }}>
                        <div className="bar-fill" style={{ width: `${d.workloadPct}%`, background: workloadColor(d.workloadPct) }} />
                      </div>
                      <span className="mono" style={{ width: 30, textAlign: 'right', color: workloadColor(d.workloadPct), fontWeight: 600 }}>{d.workloadPct}%</span>
                      <span className="mono" style={{ width: 50, textAlign: 'right', color: 'var(--muted)' }}>{d.hoursWorked}h</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Projects */}
        <div>
          <div className="section-hd" style={{ marginBottom: 10 }}>
            <div className="section-title">Projets alloués <span className="section-count">{m.allocations.length}</span></div>
          </div>
          <div className="card">
            {m.allocations.length === 0 ? (
              <div style={{ color: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 11 }}>Aucun projet</div>
            ) : (
              m.allocations.map((a) => (
                <div
                  key={a.id}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid var(--border)', cursor: 'pointer' }}
                  onClick={() => onNav('proj-detail', a.project.id)}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.project.name}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                      <div className="bar" style={{ flex: 1, height: 3 }}>
                        <div className="bar-fill" style={{ width: `${a.project.progressPct}%`, background: 'var(--accent2)' }} />
                      </div>
                      <span className="mono" style={{ fontSize: 9, color: 'var(--muted)' }}>{a.project.progressPct}%</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
                    <span className={`pill ${PROJECT_STATUS_PILL[a.project.status] ?? 'pill-muted'}`}>
                      {PROJECT_STATUS_LABELS[a.project.status] ?? a.project.status}
                    </span>
                    <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>{a.allocationPct}%</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
