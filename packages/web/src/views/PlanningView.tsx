import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { ExportPdfButton } from '../components/ui/ExportPdfButton';

interface Phase {
  id: string;
  name: string;
  weekStart: number;
  weekEnd: number;
  status: string;
  progressPct: number;
  assignedMember: { name: string; avatarInitials: string } | null;
}

interface Project {
  id: string;
  name: string;
  status: string;
  phases: Phase[];
}

const TOTAL_WEEKS = 24;
const WEEK_LABELS = Array.from({ length: TOTAL_WEEKS }, (_, i) => `S${i + 1}`);

const PHASE_COLORS: Record<string, string> = {
  COMPLETED: 'var(--accent)',
  IN_PROGRESS: 'var(--accent2)',
  BLOCKED: 'var(--danger)',
  DELAYED: 'var(--warn)',
  TO_PLAN: 'var(--muted)',
};

export function PlanningView() {
  const { data, isLoading } = useQuery<{ data: Project[] }>({
    queryKey: ['projects', 'with-phases'],
    queryFn: () => api.get('/projects').then(async (r) => {
      const projects: Project[] = r.data.data;
      const withPhases = await Promise.all(
        projects.map(async (p) => {
          const phasesRes = await api.get<{ data: Phase[] }>(`/projects/${p.id}/phases`);
          return { ...p, phases: phasesRes.data.data };
        }),
      );
      return { data: withPhases };
    }),
  });

  const projects = data?.data ?? [];

  return (
    <>
      <div className="section-hd" style={{ marginBottom: 16 }}>
        <div className="section-title">Planning Gantt · {TOTAL_WEEKS} semaines</div>
        <div style={{ display: 'flex', gap: 8, fontSize: 10, fontFamily: 'var(--mono)', color: 'var(--muted)', alignItems: 'center' }}>
          <ExportPdfButton url="/exports/planning.pdf" filename="squad-lab-planning-gantt.pdf" size="sm" />
          {[['COMPLETED', 'var(--accent)', 'Terminé'], ['IN_PROGRESS', 'var(--accent2)', 'En cours'], ['BLOCKED', 'var(--danger)', 'Bloqué'], ['TO_PLAN', 'var(--muted)', 'À planifier']].map(([, color, label]) => (
            <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: color, display: 'inline-block' }} />
              {label}
            </span>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div style={{ color: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 12 }}>Chargement...</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          {/* Week header */}
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 4, borderBottom: '1px solid var(--border)', paddingBottom: 6, minWidth: 800 }}>
            <div style={{ width: 150, flexShrink: 0 }} />
            <div style={{ flex: 1, display: 'flex' }}>
              {WEEK_LABELS.map((w) => (
                <div key={w} style={{ flex: 1, textAlign: 'center', fontSize: 9, fontFamily: 'var(--mono)', color: 'var(--muted)' }}>{w}</div>
              ))}
            </div>
          </div>

          {/* Rows */}
          {projects.map((project) => (
            <div key={project.id} style={{ marginBottom: 16 }}>
              {/* Project label */}
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4, paddingLeft: 2 }}>
                {project.name}
              </div>
              {/* Phase rows */}
              {project.phases.length === 0 ? (
                <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--mono)', paddingLeft: 4, marginBottom: 4 }}>Aucune phase</div>
              ) : (
                project.phases.map((phase) => (
                  <div key={phase.id} style={{ display: 'flex', alignItems: 'center', marginBottom: 5, minWidth: 800 }}>
                    <div style={{ width: 150, flexShrink: 0, fontSize: 11, paddingRight: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: '22px' }}>
                      {phase.name}
                    </div>
                    <div style={{ flex: 1, height: 22, background: 'var(--bg)', borderRadius: 3, position: 'relative' }}>
                      <div
                        style={{
                          position: 'absolute',
                          left: `${((phase.weekStart - 1) / TOTAL_WEEKS) * 100}%`,
                          width: `${((phase.weekEnd - phase.weekStart + 1) / TOTAL_WEEKS) * 100}%`,
                          top: 3, height: 16,
                          borderRadius: 3,
                          background: PHASE_COLORS[phase.status] ?? 'var(--muted)',
                          display: 'flex', alignItems: 'center', padding: '0 6px',
                          fontSize: 9, fontFamily: 'var(--mono)', color: '#fff',
                          overflow: 'hidden', whiteSpace: 'nowrap',
                        }}
                      >
                        {phase.progressPct > 0 ? `${phase.progressPct}%` : phase.name.slice(0, 12)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
