import { useState } from 'react';
import { useAuth } from '../lib/auth';

export function LoginView() {
  const { login } = useAuth();
  const [email, setEmail]       = useState('jean.dupont@squadlab.io');
  const [password, setPassword] = useState('squadlab2026');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch {
      setError('Email ou mot de passe incorrect');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Animated orbs */}
      <div style={{
        position: 'fixed', inset: 0, zIndex: 0,
        background: 'var(--bg-grad)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'fixed', inset: 0, zIndex: 0,
        background: 'var(--bg-mesh-1), var(--bg-mesh-2), var(--bg-mesh-3)',
        pointerEvents: 'none',
      }} />

      {/* Glowing orb top-right */}
      <div style={{
        position: 'fixed', top: '-10%', right: '-5%',
        width: '45vw', height: '45vw',
        background: 'radial-gradient(circle, oklch(70% 0.22 265 / 0.18) 0%, transparent 70%)',
        borderRadius: '50%', pointerEvents: 'none', zIndex: 0,
      }} />
      {/* Glowing orb bottom-left */}
      <div style={{
        position: 'fixed', bottom: '-10%', left: '-5%',
        width: '40vw', height: '40vw',
        background: 'radial-gradient(circle, oklch(72% 0.20 145 / 0.14) 0%, transparent 70%)',
        borderRadius: '50%', pointerEvents: 'none', zIndex: 0,
      }} />

      {/* Card */}
      <div style={{
        position: 'relative', zIndex: 1,
        width: '100%', maxWidth: 400,
        background: 'var(--glass-bg-strong)',
        backdropFilter: 'var(--glass-blur)',
        WebkitBackdropFilter: 'var(--glass-blur)',
        border: '1px solid var(--glass-border-strong)',
        borderRadius: 20,
        padding: '36px 32px',
        boxShadow: 'var(--glass-shadow), inset 0 1px 0 rgba(255,255,255,0.1)',
        animation: 'fadeInScale 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
      }}>
        {/* Inner top highlight */}
        <div style={{
          position: 'absolute', top: 0, left: '15%', right: '15%',
          height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
          borderRadius: '0 0 1px 1px',
        }} />

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
          <div style={{
            width: 44, height: 44, flexShrink: 0,
            background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
            borderRadius: 12,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 14, fontWeight: 800, color: '#fff', fontFamily: 'var(--mono)',
            boxShadow: '0 6px 20px var(--accent-glow)',
          }}>
            SL
          </div>
          <div>
            <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: '-.03em' }}>Squad Lab</div>
            <div style={{ fontSize: 11.5, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>Gestion de Production</div>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.06em', fontFamily: 'var(--mono)' }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="gl-input"
            />
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.06em', fontFamily: 'var(--mono)' }}>
              Mot de passe
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="gl-input"
            />
          </div>

          {error && (
            <div style={{
              padding: '10px 14px', borderRadius: 9,
              background: 'var(--danger-bg)',
              border: '1px solid oklch(68% 0.22 25 / 0.3)',
              color: 'var(--danger)', fontSize: 12.5,
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '11px', fontSize: 13.5, marginTop: 4, opacity: loading ? 0.65 : 1 }}
          >
            {loading ? (
              <>
                <span style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
                Connexion...
              </>
            ) : 'Se connecter'}
          </button>
        </form>

        {/* Demo accounts */}
        <div style={{
          marginTop: 24,
          padding: '14px 16px',
          background: 'var(--glass-bg)',
          border: '1px solid var(--glass-border)',
          borderRadius: 10,
          fontSize: 11.5, color: 'var(--muted)', fontFamily: 'var(--mono)',
          lineHeight: 1.7,
        }}>
          <div style={{ marginBottom: 4, fontWeight: 700, color: 'var(--fg)', fontSize: 11 }}>
            Comptes de démonstration
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ color: 'var(--muted)' }}>Manager :</span>
            <span>jean.dupont@squadlab.io</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ color: 'var(--muted)' }}>Mot de passe :</span>
            <span style={{ color: 'var(--accent)' }}>squadlab2026</span>
          </div>
        </div>
      </div>
    </div>
  );
}

