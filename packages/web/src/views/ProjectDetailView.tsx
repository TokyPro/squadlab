import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { ExportPdfButton } from '../components/ui/ExportPdfButton';
import { ProjectFormModal } from '../components/ui/ProjectFormModal';
import { PhaseFormModal } from '../components/ui/PhaseFormModal';
import { AllocationFormModal } from '../components/ui/AllocationFormModal';
import { ConfirmDeleteModal } from '../components/ui/ConfirmDeleteModal';

interface Phase {
  id: string;
  name: string;
  description: string;
  weekStart: number;
  weekEnd: number;
  status: string;
  progressPct: number;
  assignedMemberId: string | null;
  assignedMember: { name: string; avatarInitials: string } | null;
  milestones: Array<{ id: string; name: string; weekPlanned: number; status: string; isCritical: boolean }>;
  dependsOn: Array<{ dependsOnPhaseId: string }>;
}

interface ProjectDetail {
  id: string;
  name: string;
  description: string;
  type: string;
  priority: string;
  status: string;
  progressPct: number;
  leadId: string;
  startDate: string;
  endDate: string;
  lead: { name: string; avatarInitials: string; avatarColor: string };
  allocations: Array<{ id: string; allocationPct: number; member: { id: string; name: string; avatarInitials: string; avatarColor: string } }>;
  phases: Phase[];
  weeklyData: Array<{ id: string; weekNumber: number; year: number; progressDelta: number; progressPct: number }>;
}

const STATUS_LABELS: Record<string, string> = {
  IN_PROGRESS: 'En cours', PLANNING: 'Planification', BLOCKED: 'Bloquée',
  DELIVERED: 'Livré', CANCELLED: 'Annulé',
};
const STATUS_PILL: Record<string, string> = {
  IN_PROGRESS: 'pill-blue', PLANNING: 'pill-muted', BLOCKED: 'pill-red',
  DELIVERED: 'pill-green', CANCELLED: 'pill-muted',
};
const PHASE_COLORS: Record<string, string> = {
  TO_PLAN: 'var(--muted)', IN_PROGRESS: 'var(--accent2)', COMPLETED: 'var(--accent)',
  DELAYED: 'var(--warn)', BLOCKED: 'var(--danger)',
};
const PHASE_LABELS: Record<string, string> = {
  TO_PLAN: 'À planifier', IN_PROGRESS: 'En cours', COMPLETED: 'Terminée',
  DELAYED: 'En retard', BLOCKED: 'Bloquée',
};
const PRIORITY_LABELS: Record<string, string> = {
  LOW: 'Basse', MEDIUM: 'Moyenne', HIGH: 'Haute', CRITICAL: 'Critique',
};
const PRIORITY_PILL: Record<string, string> = {
  LOW: 'pill-muted', MEDIUM: 'pill-blue', HIGH: 'pill-orange', CRITICAL: 'pill-red',
};
const MILESTONE_STATUS_COLORS: Record<string, string> = {
  UPCOMING: 'var(--accent2)', REACHED: 'var(--accent)', DELAYED: 'var(--danger)', POSTPONED: 'var(--muted)',
};

const iconBtn: React.CSSProperties = {
  padding: '2px 7px', fontSize: 10, border: '1px solid var(--border)',
  borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--mono)',
  lineHeight: 1.6, transition: 'opacity .12s',
};

interface Props {
  projectId: string;
  onNav: (id: string, entityId?: string) => void;
}

export function ProjectDetailView({ projectId, onNav }: Props) {
  const queryClient = useQueryClient();
  const [showEdit, setShowEdit] = useState(false);
  const [showDeleteProject, setShowDeleteProject] = useState(false);
  const [addPhase, setAddPhase] = useState(false);
  const [editPhase, setEditPhase] = useState<Phase | null>(null);
  const [deletePhase, setDeletePhase] = useState<Phase | null>(null);
  const [showAddAlloc, setShowAddAlloc] = useState(false);
  const [deleteAllocId, setDeleteAllocId] = useState<string | null>(null);
  const [deleteAllocName, setDeleteAllocName] = useState('');

  const { data, isLoading, error } = useQuery<{ data: ProjectDetail }>({
    queryKey: ['projects', projectId],
    queryFn: () => api.get(`/projects/${projectId}`).then((r) => r.data),
  });

  const deleteProjectMutation = useMutation({
    mutationFn: () => api.delete(`/projects/${projectId}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['projects'] }); onNav('projets'); },
  });

  const deletePhaseMutation = useMutation({
    mutationFn: (phaseId: string) => api.delete(`/projects/${projectId}/phases/${phaseId}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['projects', projectId] }); setDeletePhase(null); },
  });

  const deleteAllocMutation = useMutation({
    mutationFn: (allocId: string) => api.delete(`/projects/${projectId}/allocations/${allocId}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['projects', projectId] }); setDeleteAllocId(null); },
  });

  if (isLoading) {
    return <div style={{ color: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 12, padding: 40, textAlign: 'center' }}>Chargement...</div>;
  }
  if (error || !data?.data) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <div style={{ color: 'var(--danger)', marginBottom: 12 }}>Projet introuvable.</div>
        <button className="btn btn-ghost" onClick={() => onNav('projets')}>← Retour aux projets</button>
      </div>
    );
  }

  const p = data.data;
  const phases = p.phases ?? [];

  const weekMin = phases.length ? Math.min(...phases.map((ph) => ph.weekStart)) : 1;
  const weekMax = phases.length ? Math.max(...phases.map((ph) => ph.weekEnd)) : 52;
  const totalWeeks = Math.max(weekMax - weekMin + 1, 1);

  function phasePct(ph: Phase) {
    const start = ((ph.weekStart - weekMin) / totalWeeks) * 100;
    const width = ((ph.weekEnd - ph.weekStart + 1) / totalWeeks) * 100;
    return { left: `${start}%`, width: `${Math.max(width, 3)}%` };
  }

  function milestonePct(weekPlanned: number) {
    return ((weekPlanned - weekMin) / totalWeeks) * 100;
  }

  const allMilestones = phases.flatMap((ph) => ph.milestones.map((m) => ({ ...m, phaseName: ph.name })));
  const criticalMilestones = allMilestones.filter((m) => m.isCritical || m.status === 'DELAYED');

  return (
    <>
      {showEdit && (
        <ProjectFormModal project={p} onClose={() => setShowEdit(false)} />
      )}
      {showDeleteProject && (
        <ConfirmDeleteModal
          title="Annuler le projet"
          message={`"${p.name}" sera marqué comme Annulé. Vous pourrez le restaurer en modifiant son statut.`}
          confirmLabel="Annuler le projet"
          loading={deleteProjectMutation.isPending}
          onConfirm={() => deleteProjectMutation.mutate()}
          onClose={() => setShowDeleteProject(false)}
        />
      )}
      {(addPhase || editPhase) && (
        <PhaseFormModal
          projectId={projectId}
          phase={editPhase ?? undefined}
          onClose={() => { setAddPhase(false); setEditPhase(null); }}
        />
      )}
      {deletePhase && (
        <ConfirmDeleteModal
          title="Supprimer la phase"
          message={`La phase "${deletePhase.name}" et ses jalons associés seront supprimés définitivement.`}
          confirmLabel="Supprimer"
          loading={deletePhaseMutation.isPending}
          onConfirm={() => deletePhaseMutation.mutate(deletePhase.id)}
          onClose={() => setDeletePhase(null)}
        />
      )}
      {showAddAlloc && (
        <AllocationFormModal
          projectId={projectId}
          existingMemberIds={p.allocations.map((a) => a.member.id)}
          onClose={() => setShowAddAlloc(false)}
        />
      )}
      {deleteAllocId && (
        <ConfirmDeleteModal
          title="Retirer du projet"
          message={`${deleteAllocName} sera retiré de l'équipe allouée à ce projet.`}
          confirmLabel="Retirer"
          loading={deleteAllocMutation.isPending}
          onConfirm={() => deleteAllocMutation.mutate(deleteAllocId)}
          onClose={() => { setDeleteAllocId(null); setDeleteAllocName(''); }}
        />
      )}

      {/* Back + header */}
      <div style={{ marginBottom: 20 }}>
        <button
          className="btn btn-ghost"
          style={{ marginBottom: 14, fontSize: 11 }}
          onClick={() => onNav('projets')}
        >
          ← Projets
        </button>

        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>{p.name}</h2>
              <span className={`pill ${STATUS_PILL[p.status] ?? 'pill-muted'}`}>{STATUS_LABELS[p.status] ?? p.status}</span>
              <span className={`pill ${PRIORITY_PILL[p.priority] ?? 'pill-muted'}`}>{PRIORITY_LABELS[p.priority] ?? p.priority}</span>
            </div>
            {p.description && (
              <div style={{ fontSize: 12, color: 'var(--muted)', maxWidth: 600 }}>{p.description}</div>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, flexShrink: 0 }}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <button
                className="btn btn-ghost"
                style={{ fontSize: 11 }}
                onClick={() => setShowEdit(true)}
              >
                Modifier
              </button>
              <button
                onClick={() => setShowDeleteProject(true)}
                style={{ padding: '5px 12px', fontSize: 11, background: 'var(--danger-bg)', border: '1px solid oklch(68% 0.22 25 / 0.3)', borderRadius: 'var(--radius)', cursor: 'pointer', color: 'var(--danger)', fontWeight: 600 }}
              >
                Annuler
              </button>
              <ExportPdfButton
                url={`/exports/project/${p.id}.pdf`}
                filename={`squad-lab-projet-${p.id.slice(0, 8)}.pdf`}
                label="Exporter PDF"
                size="sm"
              />
            </div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)', textAlign: 'right' }}>
              <div>Lead: <strong style={{ color: 'var(--fg)' }}>{p.lead.name}</strong></div>
              <div>{new Date(p.startDate).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })} → {new Date(p.endDate).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })}</div>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="bar" style={{ flex: 1, height: 6 }}>
            <div
              className="bar-fill"
              style={{
                width: `${p.progressPct}%`,
                background: p.status === 'BLOCKED' ? 'var(--danger)' : p.status === 'DELIVERED' ? 'var(--accent)' : 'var(--accent2)',
              }}
            />
          </div>
          <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--fg)', flexShrink: 0 }}>{p.progressPct}%</span>
        </div>
      </div>

      {/* KPIs row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 20 }}>
        <div className="kpi-card" style={{ '--c': 'var(--accent2)' } as React.CSSProperties}>
          <div className="kpi-label">Phases</div>
          <div className="kpi-value" style={{ fontSize: 22 }}>{phases.length}</div>
          <div className="kpi-delta">{phases.filter((ph) => ph.status === 'COMPLETED').length} terminées</div>
        </div>
        <div className="kpi-card" style={{ '--c': 'var(--accent)' } as React.CSSProperties}>
          <div className="kpi-label">Membres</div>
          <div className="kpi-value" style={{ fontSize: 22 }}>{p.allocations.length}</div>
          <div className="kpi-delta">alloués au projet</div>
        </div>
        <div className="kpi-card" style={{ '--c': 'var(--warn)' } as React.CSSProperties}>
          <div className="kpi-label">Jalons</div>
          <div className="kpi-value" style={{ fontSize: 22 }}>{allMilestones.length}</div>
          <div className="kpi-delta">{allMilestones.filter((m) => m.status === 'REACHED').length} atteints</div>
        </div>
        <div className="kpi-card" style={{ '--c': 'var(--danger)' } as React.CSSProperties}>
          <div className="kpi-label">Bloquées</div>
          <div className="kpi-value" style={{ fontSize: 22 }}>{phases.filter((ph) => ph.status === 'BLOCKED').length}</div>
          <div className="kpi-delta">{phases.filter((ph) => ph.status === 'DELAYED').length} en retard</div>
        </div>
      </div>

      {/* Gantt */}
      {phases.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-title">Planification — Gantt des phases</div>

          <div style={{ display: 'flex', marginBottom: 4, paddingLeft: 140 }}>
            {Array.from({ length: Math.min(totalWeeks, 26) }, (_, i) => weekMin + i * Math.ceil(totalWeeks / 6)).slice(0, 6).map((w) => (
              <div key={w} style={{ flex: 1, fontSize: 9, fontFamily: 'var(--mono)', color: 'var(--muted)', textAlign: 'center' }}>
                S{w}
              </div>
            ))}
          </div>

          {phases.map((ph) => {
            const { left, width } = phasePct(ph);
            return (
              <div key={ph.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <div style={{ width: 132, flexShrink: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ph.name}</div>
                  <div style={{ fontSize: 9, fontFamily: 'var(--mono)', color: 'var(--muted)' }}>S{ph.weekStart}–S{ph.weekEnd}</div>
                </div>
                <div style={{ flex: 1, height: 22, background: 'var(--bg)', borderRadius: 3, position: 'relative', border: '1px solid var(--border)' }}>
                  <div
                    style={{
                      position: 'absolute', top: 0, left, width, height: '100%',
                      background: PHASE_COLORS[ph.status] ?? 'var(--muted)',
                      borderRadius: 3, display: 'flex', alignItems: 'center',
                      padding: '0 6px', fontSize: 9, fontFamily: 'var(--mono)',
                      color: '#fff', overflow: 'hidden', whiteSpace: 'nowrap',
                      opacity: ph.status === 'TO_PLAN' ? 0.5 : 1,
                    }}
                  >
                    {ph.name} · {ph.progressPct}%
                  </div>
                  {ph.milestones.map((m) => {
                    const ml = milestonePct(m.weekPlanned);
                    return (
                      <div
                        key={m.id}
                        title={`${m.name} (S${m.weekPlanned})`}
                        style={{
                          position: 'absolute', left: `${ml}%`, top: '50%',
                          transform: 'translate(-50%, -50%) rotate(45deg)',
                          width: 8, height: 8,
                          background: MILESTONE_STATUS_COLORS[m.status] ?? 'var(--muted)',
                          borderRadius: 1,
                          border: m.isCritical ? '1.5px solid #fff' : 'none',
                          zIndex: 1,
                        }}
                      />
                    );
                  })}
                </div>
                <div style={{ width: 28, textAlign: 'right', fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--muted)', flexShrink: 0 }}>
                  {ph.progressPct}%
                </div>
              </div>
            );
          })}

          <div style={{ display: 'flex', gap: 14, marginTop: 10, flexWrap: 'wrap' }}>
            {Object.entries(PHASE_LABELS).map(([k, v]) => (
              <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 9, fontFamily: 'var(--mono)', color: 'var(--muted)' }}>
                <div style={{ width: 10, height: 10, background: PHASE_COLORS[k], borderRadius: 2 }} />
                {v}
              </div>
            ))}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 9, fontFamily: 'var(--mono)', color: 'var(--muted)' }}>
              <div style={{ width: 8, height: 8, background: 'var(--accent2)', transform: 'rotate(45deg)', borderRadius: 1 }} />
              Jalon
            </div>
          </div>
        </div>
      )}

      <div className="grid-2">
        {/* Phases table */}
        <div>
          <div className="section-hd" style={{ marginBottom: 10 }}>
            <div className="section-title">Phases <span className="section-count">{phases.length}</span></div>
            <button className="btn btn-primary" style={{ fontSize: 11 }} onClick={() => setAddPhase(true)}>+ Phase</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Phase</th><th>Statut</th><th>Avancement</th><th>Responsable</th><th></th></tr>
              </thead>
              <tbody>
                {phases.map((ph) => (
                  <tr key={ph.id}>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 12 }}>{ph.name}</div>
                      <div style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>S{ph.weekStart}–S{ph.weekEnd}</div>
                    </td>
                    <td>
                      <span className={`pill ${ph.status === 'COMPLETED' ? 'pill-green' : ph.status === 'IN_PROGRESS' ? 'pill-blue' : ph.status === 'BLOCKED' ? 'pill-red' : ph.status === 'DELAYED' ? 'pill-orange' : 'pill-muted'}`}>
                        {PHASE_LABELS[ph.status] ?? ph.status}
                      </span>
                    </td>
                    <td style={{ width: 120 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div className="bar" style={{ flex: 1 }}>
                          <div className="bar-fill" style={{ width: `${ph.progressPct}%`, background: PHASE_COLORS[ph.status] ?? 'var(--accent)' }} />
                        </div>
                        <span className="mono" style={{ fontSize: 10, width: 26, textAlign: 'right' }}>{ph.progressPct}%</span>
                      </div>
                    </td>
                    <td style={{ fontSize: 11 }}>
                      {ph.assignedMember ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div className="av" style={{ background: 'var(--accent2)', fontSize: 8 }}>{ph.assignedMember.avatarInitials}</div>
                          {ph.assignedMember.name.split(' ')[0]}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--muted)', fontFamily: 'var(--mono)' }}>—</span>
                      )}
                    </td>
                    <td style={{ width: 72 }}>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          onClick={() => setEditPhase(ph)}
                          style={{ ...iconBtn, background: 'var(--glass-bg)', color: 'var(--fg)' }}
                          title="Modifier"
                        >
                          ✎
                        </button>
                        <button
                          onClick={() => setDeletePhase(ph)}
                          style={{ ...iconBtn, background: 'var(--danger-bg)', border: '1px solid oklch(68% 0.22 25 / 0.3)', color: 'var(--danger)' }}
                          title="Supprimer"
                        >
                          ✕
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {phases.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 11, textAlign: 'center', padding: '16px 0' }}>
                      Aucune phase — <button className="btn btn-ghost" style={{ fontSize: 11, display: 'inline' }} onClick={() => setAddPhase(true)}>créer la première</button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Team + milestones */}
        <div>
          {/* Team */}
          <div className="section-hd" style={{ marginBottom: 10 }}>
            <div className="section-title">Équipe allouée <span className="section-count">{p.allocations.length}</span></div>
            <button className="btn btn-primary" style={{ fontSize: 11 }} onClick={() => setShowAddAlloc(true)}>+ Membre</button>
          </div>
          <div className="card" style={{ marginBottom: 16 }}>
            {p.allocations.length === 0 ? (
              <div style={{ color: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 11 }}>
                Aucun membre alloué — <button className="btn btn-ghost" style={{ fontSize: 11, display: 'inline' }} onClick={() => setShowAddAlloc(true)}>ajouter</button>
              </div>
            ) : (
              p.allocations.map((a) => (
                <div
                  key={a.id}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 9, marginBottom: 9, borderBottom: '1px solid var(--border)' }}
                >
                  <div
                    className="av"
                    style={{ background: a.member.avatarColor, cursor: 'pointer', flexShrink: 0 }}
                    onClick={() => onNav('membre-detail', a.member.id)}
                  >
                    {a.member.avatarInitials}
                  </div>
                  <div style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => onNav('membre-detail', a.member.id)}>
                    <div style={{ fontSize: 12, fontWeight: 600 }}>{a.member.name}</div>
                    <div className="bar" style={{ marginTop: 4, height: 3 }}>
                      <div className="bar-fill" style={{ width: `${a.allocationPct}%`, background: 'var(--accent2)' }} />
                    </div>
                  </div>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--muted)', flexShrink: 0 }}>{a.allocationPct}%</span>
                  <button
                    onClick={() => { setDeleteAllocId(a.id); setDeleteAllocName(a.member.name); }}
                    style={{ ...iconBtn, background: 'var(--danger-bg)', border: '1px solid oklch(68% 0.22 25 / 0.3)', color: 'var(--danger)', flexShrink: 0 }}
                    title="Retirer du projet"
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Critical milestones */}
          {criticalMilestones.length > 0 && (
            <>
              <div className="section-hd" style={{ marginBottom: 10 }}>
                <div className="section-title">Jalons critiques <span className="section-count">{criticalMilestones.length}</span></div>
              </div>
              <div className="card">
                {criticalMilestones.map((m) => (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, paddingBottom: 9, marginBottom: 9, borderBottom: '1px solid var(--border)' }}>
                    <div
                      style={{
                        width: 10, height: 10, background: MILESTONE_STATUS_COLORS[m.status] ?? 'var(--muted)',
                        transform: 'rotate(45deg)', borderRadius: 1, flexShrink: 0, marginTop: 3,
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 600 }}>{m.name}</div>
                      <div style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>{m.phaseName} · S{m.weekPlanned}</div>
                    </div>
                    <span className={`pill ${m.status === 'REACHED' ? 'pill-green' : m.status === 'DELAYED' ? 'pill-red' : 'pill-blue'}`} style={{ fontSize: 9 }}>
                      {m.status === 'REACHED' ? 'Atteint' : m.status === 'DELAYED' ? 'Retard' : 'À venir'}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
