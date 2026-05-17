import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { ImportModal } from '../components/ImportModal';
import { ProjectFormModal } from '../components/ui/ProjectFormModal';
import { ConfirmDeleteModal } from '../components/ui/ConfirmDeleteModal';

interface Project {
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
  _count: { allocations: number };
}

const STATUS_LABELS: Record<string, string> = {
  IN_PROGRESS: 'En cours',
  PLANNING: 'Planification',
  BLOCKED: 'Bloquée',
  DELIVERED: 'Livré',
  CANCELLED: 'Annulé',
};

const STATUS_PILL: Record<string, string> = {
  IN_PROGRESS: 'pill-blue',
  PLANNING: 'pill-muted',
  BLOCKED: 'pill-red',
  DELIVERED: 'pill-green',
  CANCELLED: 'pill-muted',
};

function progressColor(status: string): string {
  if (status === 'BLOCKED') return 'var(--danger)';
  if (status === 'DELIVERED') return 'var(--accent)';
  if (status === 'PLANNING') return 'var(--muted)';
  return 'var(--accent2)';
}

const actionBtnBase: React.CSSProperties = {
  fontSize: 10, padding: '2px 8px',
  border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
  cursor: 'pointer', fontFamily: 'var(--mono)', lineHeight: 1.6,
  transition: 'opacity .12s',
};

export function ProjectsView({ onNav }: { onNav: (id: string, entityId?: string) => void }) {
  const [filter, setFilter] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [deleteProject, setDeleteProject] = useState<Project | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{ data: Project[] }>({
    queryKey: ['projects'],
    queryFn: () => api.get('/projects').then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/projects/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setDeleteProject(null);
    },
  });

  const projects = (data?.data ?? []).filter((p) => !filter || p.status === filter);

  return (
    <>
      {showImport && <ImportModal type="projects" onClose={() => setShowImport(false)} />}
      {(showCreate || editProject) && (
        <ProjectFormModal
          project={editProject ?? undefined}
          onClose={() => { setShowCreate(false); setEditProject(null); }}
        />
      )}
      {deleteProject && (
        <ConfirmDeleteModal
          title="Annuler le projet"
          message={`"${deleteProject.name}" sera marqué comme Annulé. Vous pourrez le restaurer en modifiant son statut.`}
          confirmLabel="Annuler le projet"
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteProject.id)}
          onClose={() => setDeleteProject(null)}
        />
      )}

      <div className="section-hd" style={{ marginBottom: 16 }}>
        <div className="section-title">
          Tous les projets <span className="section-count">{projects.length}</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{ fontSize: 12, padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--surface)', color: 'var(--fg)', fontFamily: 'var(--mono)' }}
          >
            <option value="">Tous les statuts</option>
            <option value="IN_PROGRESS">En cours</option>
            <option value="PLANNING">Planification</option>
            <option value="BLOCKED">Bloqué</option>
            <option value="DELIVERED">Livré</option>
          </select>
          <button className="btn btn-ghost" style={{ fontSize: 11 }} onClick={() => setShowImport(true)}>Importer CSV</button>
          <button className="btn btn-primary" style={{ fontSize: 11 }} onClick={() => setShowCreate(true)}>+ Nouveau projet</button>
        </div>
      </div>

      {isLoading ? (
        <div style={{ color: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 12, padding: 20 }}>Chargement...</div>
      ) : (
        <div className="grid-3">
          {projects.map((p) => (
            <div
              key={p.id}
              className="card"
              onClick={() => onNav('proj-detail', p.id)}
              onMouseEnter={() => setHoveredId(p.id)}
              onMouseLeave={() => setHoveredId(null)}
              style={{
                cursor: 'pointer', position: 'relative',
                transition: 'border-color .12s, box-shadow .12s',
                borderColor: p.status === 'BLOCKED' ? 'oklch(88% 0.08 22)' : hoveredId === p.id ? 'var(--accent)' : undefined,
                boxShadow: hoveredId === p.id ? '0 0 0 2px var(--accent-bg)' : '',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>{p.description.slice(0, 40)}</div>
                </div>
                <span className={`pill ${STATUS_PILL[p.status] ?? 'pill-muted'}`}>{STATUS_LABELS[p.status] ?? p.status}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
                <div className="bar" style={{ flex: 1 }}>
                  <div className="bar-fill" style={{ width: `${p.progressPct}%`, background: progressColor(p.status) }} />
                </div>
                <span className="mono" style={{ fontSize: 12, color: p.status === 'BLOCKED' ? 'var(--danger)' : 'var(--muted)' }}>{p.progressPct}%</span>
              </div>

              {/* Footer: Lead + date / actions on hover */}
              <div style={{ marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--mono)', minHeight: 22 }}>
                <span>Lead: {p.lead.name.split(' ')[0]} {p.lead.name.split(' ')[1]?.[0]}.</span>
                {hoveredId === p.id ? (
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button
                      onClick={(e) => { e.stopPropagation(); setEditProject(p); }}
                      style={{ ...actionBtnBase, background: 'var(--glass-bg)', color: 'var(--fg)' }}
                    >
                      Modifier
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setDeleteProject(p); }}
                      style={{ ...actionBtnBase, background: 'var(--danger-bg)', border: '1px solid oklch(68% 0.22 25 / 0.3)', color: 'var(--danger)' }}
                    >
                      Suppr.
                    </button>
                  </div>
                ) : (
                  <span style={{ color: p.status === 'BLOCKED' ? 'var(--danger)' : undefined }}>
                    {p.status === 'BLOCKED' ? '⚠ ' : ''}{new Date(p.endDate).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })}
                  </span>
                )}
              </div>
            </div>
          ))}

          {/* Add project card */}
          <div
            className="card"
            onClick={() => setShowCreate(true)}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 120, cursor: 'pointer', borderStyle: 'dashed', opacity: .45 }}
          >
            <div style={{ fontSize: 22, color: 'var(--muted)' }}>+</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>Nouveau projet</div>
          </div>
        </div>
      )}
    </>
  );
}
