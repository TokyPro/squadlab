import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { ImportModal } from '../components/ImportModal';
import { ExportPdfButton } from '../components/ui/ExportPdfButton';
import { MemberFormModal } from '../components/ui/MemberFormModal';
import { ConfirmDeleteModal } from '../components/ui/ConfirmDeleteModal';

interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  skills: string[];
  hiredAt: string;
  avatarInitials: string;
  avatarColor: string;
}

interface Workload {
  memberId: string;
  name: string;
  workloadPct: number;
}

const ROLE_LABELS: Record<string, string> = {
  MANAGER: 'Manager',
  TEAM_LEAD: 'Tech Lead',
  MEMBER: 'Développeur',
};

function workloadPill(pct: number): { cls: string; label: string } {
  if (pct >= 90) return { cls: 'pill-red', label: `${pct}% — Surchargé` };
  if (pct >= 75) return { cls: 'pill-orange', label: `${pct}% — Chargé` };
  if (pct >= 50) return { cls: 'pill-blue', label: `${pct}% — Normal` };
  return { cls: 'pill-green', label: `${pct}% — Disponible` };
}

const actionBtnBase: React.CSSProperties = {
  fontSize: 10, padding: '2px 8px',
  border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
  cursor: 'pointer', fontFamily: 'var(--mono)', lineHeight: 1.6,
};

export function TeamView({ onNav }: { onNav: (id: string, entityId?: string) => void }) {
  const [showImport, setShowImport] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [editMember, setEditMember] = useState<Member | null>(null);
  const [deleteMember, setDeleteMember] = useState<Member | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: membersData, isLoading } = useQuery<{ data: Member[] }>({
    queryKey: ['members'],
    queryFn: () => api.get('/members').then((r) => r.data),
  });
  const { data: workloadData } = useQuery<{ data: Workload[] }>({
    queryKey: ['members', 'workload'],
    queryFn: () => api.get('/members/workload').then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/members/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      setDeleteMember(null);
    },
  });

  const members = membersData?.data ?? [];
  const workloadMap = Object.fromEntries(
    (workloadData?.data ?? []).map((w) => [w.memberId, w.workloadPct]),
  );

  const avgWorkload = members.length
    ? Math.round(Object.values(workloadMap).reduce((a, b) => a + b, 0) / Math.max(Object.values(workloadMap).length, 1))
    : 0;
  const overloaded = Object.values(workloadMap).filter((w) => w >= 90).length;

  return (
    <>
      {showImport && <ImportModal type="members" onClose={() => setShowImport(false)} />}
      {(showCreate || editMember) && (
        <MemberFormModal
          member={editMember ?? undefined}
          onClose={() => { setShowCreate(false); setEditMember(null); }}
        />
      )}
      {deleteMember && (
        <ConfirmDeleteModal
          title="Désactiver le membre"
          message={`"${deleteMember.name}" sera désactivé (statut Inactif) et ne pourra plus se connecter. Cette action est réversible.`}
          confirmLabel="Désactiver"
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteMember.id)}
          onClose={() => setDeleteMember(null)}
        />
      )}

      <div className="section-hd" style={{ marginBottom: 16 }}>
        <div className="section-title">
          Équipe <span className="section-count">{members.length}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>
            Charge moy. <strong style={{ color: 'var(--fg)' }}>{avgWorkload}%</strong>
            {overloaded > 0 && <> · <span style={{ color: 'var(--danger)' }}>{overloaded} surchargé{overloaded > 1 ? 's' : ''}</span></>}
          </div>
          <button className="btn btn-ghost" style={{ fontSize: 11 }} onClick={() => setShowImport(true)}>Importer CSV</button>
          <button className="btn btn-primary" style={{ fontSize: 11 }} onClick={() => setShowCreate(true)}>+ Nouveau membre</button>
          <ExportPdfButton url="/exports/team.pdf" filename="squad-lab-equipe.pdf" size="sm" />
        </div>
      </div>

      {isLoading ? (
        <div style={{ color: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 12, padding: 20 }}>Chargement...</div>
      ) : (
        <div className="grid-3">
          {members.map((m) => {
            const wl = workloadMap[m.id] ?? 0;
            const { cls, label } = workloadPill(wl);
            const isHovered = hoveredId === m.id;
            return (
              <div
                key={m.id}
                className="card"
                style={{ cursor: 'pointer', transition: 'border-color .12s', borderColor: isHovered ? 'var(--accent)' : 'var(--border)' }}
                onClick={() => onNav('membre-detail', m.id)}
                onMouseEnter={() => setHoveredId(m.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
                  <div className="av av-xl" style={{ background: m.avatarColor, width: 48, height: 48, fontSize: 16, flexShrink: 0 }}>
                    {m.avatarInitials}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{m.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>{ROLE_LABELS[m.role] ?? m.role}</div>
                    <span className={`pill ${cls}`} style={{ marginTop: 4 }}>{label}</span>
                  </div>
                </div>

                <div style={{ marginBottom: 10 }}>
                  <div className="bar">
                    <div
                      className="bar-fill"
                      style={{ width: `${wl}%`, background: wl >= 90 ? 'var(--danger)' : wl >= 75 ? 'var(--warn)' : 'var(--accent)' }}
                    />
                  </div>
                </div>

                {/* Skills */}
                <div style={{ minHeight: 24 }}>
                  {m.skills.slice(0, 4).map((s) => (
                    <span key={s} className="skill-tag">{s}</span>
                  ))}
                  {m.skills.length > 4 && <span className="skill-tag">+{m.skills.length - 4}</span>}
                </div>

                {/* Footer actions on hover */}
                <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end', gap: 5, minHeight: 22 }}>
                  {isHovered && (
                    <>
                      <button
                        onClick={(e) => { e.stopPropagation(); setEditMember(m); }}
                        style={{ ...actionBtnBase, background: 'var(--glass-bg)', color: 'var(--fg)' }}
                      >
                        Modifier
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); setDeleteMember(m); }}
                        style={{ ...actionBtnBase, background: 'var(--danger-bg)', border: '1px solid oklch(68% 0.22 25 / 0.3)', color: 'var(--danger)' }}
                      >
                        Désactiver
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {/* Add member card */}
          <div
            className="card"
            onClick={() => setShowCreate(true)}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 140, cursor: 'pointer', borderStyle: 'dashed', opacity: .45 }}
          >
            <div style={{ fontSize: 22, color: 'var(--muted)' }}>+</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>Nouveau membre</div>
          </div>
        </div>
      )}
    </>
  );
}
