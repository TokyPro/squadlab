import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';

interface MemberData {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  status?: string;
  hiredAt?: string;
  skills?: string[];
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

export function MemberFormModal({ member, onClose }: { member?: MemberData; onClose: () => void }) {
  const isEdit = !!member?.id;
  const queryClient = useQueryClient();

  const toDate = (iso?: string) => (iso ? iso.slice(0, 10) : '');

  const [form, setForm] = useState({
    name: member?.name ?? '',
    email: member?.email ?? '',
    password: '',
    role: member?.role ?? 'MEMBER',
    status: member?.status ?? 'ACTIVE',
    hiredAt: toDate(member?.hiredAt),
    skills: (member?.skills ?? []).join(', '),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof typeof form>(k: K, v: typeof form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.name || !form.email) {
      setError('Le nom et l\'email sont obligatoires.');
      return;
    }
    if (!isEdit && form.password.length < 8) {
      setError('Le mot de passe doit faire au moins 8 caractères.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const skills = form.skills.split(',').map((s) => s.trim()).filter(Boolean);
      if (isEdit) {
        await api.put(`/members/${member!.id}`, {
          name: form.name,
          email: form.email,
          role: form.role,
          status: form.status,
          ...(form.hiredAt ? { hiredAt: new Date(form.hiredAt).toISOString() } : {}),
          skills,
        });
      } else {
        await api.post('/members', {
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          hiredAt: form.hiredAt ? new Date(form.hiredAt).toISOString() : new Date().toISOString(),
          skills,
        });
      }
      queryClient.invalidateQueries({ queryKey: ['members'] });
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
      <div className="card" style={{ width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>{isEdit ? 'Modifier le membre' : 'Nouveau membre'}</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--muted)', lineHeight: 1, padding: '0 2px' }}>×</button>
        </div>

        <label>
          <span style={lStyle}>Nom complet *</span>
          <input style={iStyle} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Prénom Nom" />
        </label>

        <label>
          <span style={lStyle}>Email *</span>
          <input style={iStyle} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="prenom.nom@example.com" />
        </label>

        {!isEdit && (
          <label>
            <span style={lStyle}>Mot de passe * (min. 8 caractères)</span>
            <input style={iStyle} type="password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="••••••••" />
          </label>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label>
            <span style={lStyle}>Rôle</span>
            <select style={iStyle} value={form.role} onChange={(e) => set('role', e.target.value)}>
              <option value="MEMBER">Développeur</option>
              <option value="TEAM_LEAD">Tech Lead</option>
              <option value="MANAGER">Manager</option>
            </select>
          </label>
          {isEdit ? (
            <label>
              <span style={lStyle}>Statut</span>
              <select style={iStyle} value={form.status} onChange={(e) => set('status', e.target.value)}>
                <option value="ACTIVE">Actif</option>
                <option value="LEAVE">Congé</option>
                <option value="INACTIVE">Inactif</option>
              </select>
            </label>
          ) : (
            <label>
              <span style={lStyle}>Date d'embauche</span>
              <input style={iStyle} type="date" value={form.hiredAt} onChange={(e) => set('hiredAt', e.target.value)} />
            </label>
          )}
        </div>

        {isEdit && (
          <label>
            <span style={lStyle}>Date d'embauche</span>
            <input style={iStyle} type="date" value={form.hiredAt} onChange={(e) => set('hiredAt', e.target.value)} />
          </label>
        )}

        <label>
          <span style={lStyle}>Compétences (séparées par virgule)</span>
          <input
            style={iStyle}
            value={form.skills}
            onChange={(e) => set('skills', e.target.value)}
            placeholder="React, TypeScript, Node.js"
          />
        </label>

        {error && (
          <div style={{ padding: '8px 12px', background: 'var(--danger-bg)', border: '1px solid oklch(68% 0.22 25 / 0.3)', borderRadius: 'var(--radius)', fontSize: 12, color: 'var(--danger)' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
          <button className="btn btn-ghost" onClick={onClose} disabled={loading}>Annuler</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading} style={{ opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Enregistrement…' : isEdit ? 'Enregistrer' : 'Créer le membre'}
          </button>
        </div>
      </div>
    </div>
  );
}
