import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';

interface Member { id: string; name: string; }

interface PhaseData {
  id?: string;
  name?: string;
  description?: string;
  weekStart?: number;
  weekEnd?: number;
  status?: string;
  progressPct?: number;
  assignedMemberId?: string | null;
}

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

export function PhaseFormModal({
  projectId,
  phase,
  onClose,
}: {
  projectId: string;
  phase?: PhaseData;
  onClose: () => void;
}) {
  const isEdit = !!phase?.id;
  const queryClient = useQueryClient();

  const { data: membersData } = useQuery<{ data: Member[] }>({
    queryKey: ['members'],
    queryFn: () => api.get('/members').then((r) => r.data),
  });
  const members = membersData?.data ?? [];

  const [form, setForm] = useState({
    name: phase?.name ?? '',
    description: phase?.description ?? '',
    weekStart: phase?.weekStart ?? 1,
    weekEnd: phase?.weekEnd ?? 4,
    status: phase?.status ?? 'TO_PLAN',
    progressPct: phase?.progressPct ?? 0,
    assignedMemberId: phase?.assignedMemberId ?? '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof typeof form>(k: K, v: typeof form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.name) { setError('Le nom de la phase est obligatoire.'); return; }
    if (Number(form.weekEnd) < Number(form.weekStart)) { setError('La semaine de fin doit être ≥ semaine de début.'); return; }
    setLoading(true);
    setError('');
    try {
      const body = {
        name: form.name,
        description: form.description,
        weekStart: Number(form.weekStart),
        weekEnd: Number(form.weekEnd),
        ...(isEdit ? { status: form.status, progressPct: Number(form.progressPct) } : {}),
        assignedMemberId: form.assignedMemberId || null,
      };
      if (isEdit) {
        await api.put(`/projects/${projectId}/phases/${phase!.id}`, body);
      } else {
        await api.post(`/projects/${projectId}/phases`, body);
      }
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
      <div className="card" style={{ width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>{isEdit ? 'Modifier la phase' : 'Nouvelle phase'}</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--muted)', lineHeight: 1, padding: '0 2px' }}>×</button>
        </div>

        <label>
          <span style={lStyle}>Nom *</span>
          <input style={iStyle} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Nom de la phase" />
        </label>

        <label>
          <span style={lStyle}>Description</span>
          <textarea
            style={{ ...iStyle, minHeight: 50, resize: 'vertical' }}
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Description (optionnel)"
          />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label>
            <span style={lStyle}>Semaine début *</span>
            <input style={iStyle} type="number" min={1} max={52} value={form.weekStart} onChange={(e) => set('weekStart', Number(e.target.value))} />
          </label>
          <label>
            <span style={lStyle}>Semaine fin *</span>
            <input style={iStyle} type="number" min={1} max={52} value={form.weekEnd} onChange={(e) => set('weekEnd', Number(e.target.value))} />
          </label>
        </div>

        {isEdit && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label>
              <span style={lStyle}>Statut</span>
              <select style={iStyle} value={form.status} onChange={(e) => set('status', e.target.value)}>
                <option value="TO_PLAN">À planifier</option>
                <option value="IN_PROGRESS">En cours</option>
                <option value="COMPLETED">Terminée</option>
                <option value="DELAYED">En retard</option>
                <option value="BLOCKED">Bloquée</option>
              </select>
            </label>
            <label>
              <span style={lStyle}>Avancement (%)</span>
              <input
                style={iStyle} type="number" min={0} max={100}
                value={form.progressPct}
                onChange={(e) => set('progressPct', Number(e.target.value))}
              />
            </label>
          </div>
        )}

        <label>
          <span style={lStyle}>Responsable</span>
          <select style={iStyle} value={form.assignedMemberId ?? ''} onChange={(e) => set('assignedMemberId', e.target.value)}>
            <option value="">— Aucun —</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </label>

        {error && (
          <div style={{ padding: '8px 12px', background: 'var(--danger-bg)', border: '1px solid oklch(68% 0.22 25 / 0.3)', borderRadius: 'var(--radius)', fontSize: 12, color: 'var(--danger)' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
          <button className="btn btn-ghost" onClick={onClose} disabled={loading}>Annuler</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading} style={{ opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Enregistrement…' : isEdit ? 'Enregistrer' : 'Créer la phase'}
          </button>
        </div>
      </div>
    </div>
  );
}
