import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';

interface Member { id: string; name: string; }

interface ProjectData {
  id?: string;
  name?: string;
  description?: string;
  type?: string;
  priority?: string;
  status?: string;
  progressPct?: number;
  leadId?: string;
  startDate?: string;
  endDate?: string;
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

export function ProjectFormModal({ project, onClose }: { project?: ProjectData; onClose: () => void }) {
  const isEdit = !!project?.id;
  const queryClient = useQueryClient();

  const { data: membersData } = useQuery<{ data: Member[] }>({
    queryKey: ['members'],
    queryFn: () => api.get('/members').then((r) => r.data),
  });
  const members = membersData?.data ?? [];

  const toDate = (iso?: string) => (iso ? iso.slice(0, 10) : '');

  const [form, setForm] = useState({
    name: project?.name ?? '',
    description: project?.description ?? '',
    type: project?.type ?? 'Software',
    priority: project?.priority ?? 'MEDIUM',
    status: project?.status ?? 'PLANNING',
    leadId: project?.leadId ?? '',
    startDate: toDate(project?.startDate),
    endDate: toDate(project?.endDate),
    progressPct: project?.progressPct ?? 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof typeof form>(k: K, v: typeof form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.name || !form.leadId || !form.startDate || !form.endDate) {
      setError('Veuillez remplir tous les champs obligatoires (*).');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const body = {
        name: form.name,
        description: form.description,
        type: form.type,
        priority: form.priority,
        leadId: form.leadId,
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString(),
        ...(isEdit ? { status: form.status, progressPct: Number(form.progressPct) } : {}),
      };
      if (isEdit) {
        await api.put(`/projects/${project!.id}`, body);
      } else {
        await api.post('/projects', body);
      }
      queryClient.invalidateQueries({ queryKey: ['projects'] });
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
      <div className="card" style={{ width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>{isEdit ? 'Modifier le projet' : 'Nouveau projet'}</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--muted)', lineHeight: 1, padding: '0 2px' }}>×</button>
        </div>

        <label>
          <span style={lStyle}>Nom *</span>
          <input style={iStyle} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Nom du projet" />
        </label>

        <label>
          <span style={lStyle}>Description</span>
          <textarea
            style={{ ...iStyle, minHeight: 56, resize: 'vertical' }}
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Description courte"
          />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label>
            <span style={lStyle}>Type</span>
            <input style={iStyle} value={form.type} onChange={(e) => set('type', e.target.value)} placeholder="Software" />
          </label>
          <label>
            <span style={lStyle}>Priorité *</span>
            <select style={iStyle} value={form.priority} onChange={(e) => set('priority', e.target.value)}>
              <option value="LOW">Basse</option>
              <option value="MEDIUM">Moyenne</option>
              <option value="HIGH">Haute</option>
              <option value="CRITICAL">Critique</option>
            </select>
          </label>
        </div>

        {isEdit && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label>
              <span style={lStyle}>Statut</span>
              <select style={iStyle} value={form.status} onChange={(e) => set('status', e.target.value)}>
                <option value="PLANNING">Planification</option>
                <option value="IN_PROGRESS">En cours</option>
                <option value="BLOCKED">Bloqué</option>
                <option value="DELIVERED">Livré</option>
                <option value="CANCELLED">Annulé</option>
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
          <span style={lStyle}>Chef de projet *</span>
          <select style={iStyle} value={form.leadId} onChange={(e) => set('leadId', e.target.value)}>
            <option value="">— Sélectionner —</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label>
            <span style={lStyle}>Date début *</span>
            <input style={iStyle} type="date" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />
          </label>
          <label>
            <span style={lStyle}>Date fin *</span>
            <input style={iStyle} type="date" value={form.endDate} onChange={(e) => set('endDate', e.target.value)} />
          </label>
        </div>

        {error && (
          <div style={{ padding: '8px 12px', background: 'var(--danger-bg)', border: '1px solid oklch(68% 0.22 25 / 0.3)', borderRadius: 'var(--radius)', fontSize: 12, color: 'var(--danger)' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
          <button className="btn btn-ghost" onClick={onClose} disabled={loading}>Annuler</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading} style={{ opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Enregistrement…' : isEdit ? 'Enregistrer' : 'Créer le projet'}
          </button>
        </div>
      </div>
    </div>
  );
}
