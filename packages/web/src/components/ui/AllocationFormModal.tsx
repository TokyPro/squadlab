import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';

interface Member { id: string; name: string; role: string; }

const iStyle: React.CSSProperties = {
  width: '100%', padding: '7px 10px',
  background: 'var(--bg)', border: '1px solid var(--border)',
  borderRadius: 'var(--radius)', color: 'var(--fg)', fontSize: 12,
  fontFamily: 'inherit', outline: 'none',
};
const lStyle: React.CSSProperties = {
  display: 'block', fontSize: 10, fontWeight: 700, color: 'var(--muted)',
  marginBottom: 5, textTransform: 'uppercase', letterSpacing: '.06em',
};

const ROLE_LABELS: Record<string, string> = {
  MANAGER: 'Manager',
  TEAM_LEAD: 'Tech Lead',
  MEMBER: 'Développeur',
};

export function AllocationFormModal({
  projectId,
  existingMemberIds,
  onClose,
}: {
  projectId: string;
  existingMemberIds: string[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();

  const { data: membersData } = useQuery<{ data: Member[] }>({
    queryKey: ['members'],
    queryFn: () => api.get('/members').then((r) => r.data),
  });
  const available = (membersData?.data ?? []).filter((m) => !existingMemberIds.includes(m.id));

  const [form, setForm] = useState({
    memberId: '',
    allocationPct: 50,
    startDate: new Date().toISOString().slice(0, 10),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof typeof form>(k: K, v: typeof form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.memberId) { setError('Veuillez sélectionner un membre.'); return; }
    if (Number(form.allocationPct) < 1 || Number(form.allocationPct) > 100) {
      setError("L'allocation doit être entre 1 et 100%.");
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post(`/projects/${projectId}/allocations`, {
        memberId: form.memberId,
        allocationPct: Number(form.allocationPct),
        startDate: new Date(form.startDate).toISOString(),
      });
      queryClient.invalidateQueries({ queryKey: ['projects', projectId] });
      onClose();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Erreur serveur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'oklch(0% 0 0 / .55)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="card" style={{ width: '100%', maxWidth: 400, padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>Allouer un membre</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--muted)', lineHeight: 1, padding: '0 2px' }}>×</button>
        </div>

        <label>
          <span style={lStyle}>Membre *</span>
          <select style={iStyle} value={form.memberId} onChange={(e) => set('memberId', e.target.value)}>
            <option value="">— Sélectionner —</option>
            {available.map((m) => (
              <option key={m.id} value={m.id}>{m.name} — {ROLE_LABELS[m.role] ?? m.role}</option>
            ))}
          </select>
          {available.length === 0 && (
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 5, fontFamily: 'var(--mono)' }}>
              Tous les membres actifs sont déjà alloués.
            </div>
          )}
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label>
            <span style={lStyle}>Allocation (%)</span>
            <input
              style={iStyle} type="number" min={1} max={100}
              value={form.allocationPct}
              onChange={(e) => set('allocationPct', Number(e.target.value))}
            />
          </label>
          <label>
            <span style={lStyle}>Début</span>
            <input style={iStyle} type="date" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />
          </label>
        </div>

        {error && (
          <div style={{ padding: '8px 12px', background: 'var(--danger-bg)', border: '1px solid oklch(68% 0.22 25 / 0.3)', borderRadius: 'var(--radius)', fontSize: 12, color: 'var(--danger)' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
          <button className="btn btn-ghost" onClick={onClose} disabled={loading}>Annuler</button>
          <button
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={loading || available.length === 0}
            style={{ opacity: loading || available.length === 0 ? 0.6 : 1 }}
          >
            {loading ? 'Allocation…' : 'Allouer'}
          </button>
        </div>
      </div>
    </div>
  );
}
