import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../lib/auth';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const QUICK_ACTIONS = [
  { label: 'Rapport',         query: 'Génère un rapport global pour maintenant' },
  { label: 'Retards',         query: 'Quels projets sont en retard ?' },
  { label: 'Surcharges',      query: 'Qui est surchargé cette semaine ?' },
  { label: 'Tendances',       query: 'Montre les tendances de la semaine' },
  { label: 'Recommandations', query: 'Donne tes recommandations prioritaires' },
];

function mdToJsx(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/_(.*?)_/g, '<em>$1</em>')
    .replace(/\n/g, '<br />');
}

export function AiWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Bonjour ! Je suis votre agent IA Squad Lab. Posez-moi une question sur vos projets, l\'équipe ou les performances.' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [providerLabel, setProviderLabel] = useState('Claude API');
  const [modelLabel, setModelLabel] = useState('');
  const msgsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (msgsRef.current) {
      msgsRef.current.scrollTop = msgsRef.current.scrollHeight;
    }
  }, [messages, loading]);

  async function send(msg: string) {
    if (!msg.trim() || loading || !user) return;
    const userMsg: Message = { role: 'user', content: msg };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const token = localStorage.getItem('sl-access-token');
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: msg, history: messages.slice(-6) }),
      });

      if (!res.ok || !res.body) throw new Error('Erreur API');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = '';

      setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

      while (true) {
        const { done: streamDone, value } = await reader.read();
        if (streamDone) break;
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter((l) => l.startsWith('data: '));
        for (const line of lines) {
          try {
            const parsed = JSON.parse(line.slice(6)) as { text?: string; done?: boolean; meta?: { provider: string; model: string } };
            if (parsed.meta) {
              const pLabel = parsed.meta.provider === 'gemini' ? 'Gemini' : 'Claude';
              setProviderLabel(`${pLabel} API`);
              setModelLabel(parsed.meta.model);
            }
            if (parsed.text) {
              assistantText += parsed.text;
              setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = { role: 'assistant', content: assistantText };
                return updated;
              });
            }
          } catch {}
        }
      }
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', content: '❌ Erreur de connexion à l\'agent IA.' }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ai-widget">
      {/* Popup */}
      <div className={`ai-popup${open ? ' open' : ''}`}>
        {/* Header */}
        <div style={{
          padding: '14px 16px',
          borderBottom: '1px solid var(--glass-border)',
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'linear-gradient(135deg, var(--accent-bg), var(--accent2-bg))',
          flexShrink: 0,
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: 9,
            background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 15, flexShrink: 0,
            boxShadow: '0 4px 12px var(--accent-glow)',
          }}>
            ✦
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fg)' }}>Agent IA Squad Lab</div>
            <div style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>
              {providerLabel}{modelLabel ? ` · ${modelLabel}` : ''} · SELECT ONLY
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            style={{
              width: 28, height: 28, background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)', borderRadius: 7,
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--muted)', fontSize: 13,
            }}
          >
            ✕
          </button>
        </div>

        {/* Messages */}
        <div ref={msgsRef} style={{ flex: 1, overflowY: 'auto', padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {messages.map((m, i) => (
            <div
              key={i}
              style={{
                maxWidth: '92%',
                padding: '9px 13px',
                borderRadius: m.role === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                fontSize: 12.5, lineHeight: 1.6,
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                background: m.role === 'user'
                  ? 'linear-gradient(135deg, var(--accent2), var(--accent2-dim))'
                  : 'var(--glass-bg-strong)',
                color: m.role === 'user' ? '#fff' : 'var(--fg)',
                border: m.role === 'assistant' ? '1px solid var(--glass-border)' : 'none',
                boxShadow: m.role === 'user' ? '0 4px 12px var(--accent2-glow)' : 'var(--glass-shadow-sm)',
                backdropFilter: m.role === 'assistant' ? 'var(--glass-blur-sm)' : 'none',
                WebkitBackdropFilter: m.role === 'assistant' ? 'var(--glass-blur-sm)' : 'none',
              }}
              dangerouslySetInnerHTML={{ __html: mdToJsx(m.content) }}
            />
          ))}
          {loading && (
            <div className="ai-typing" style={{
              alignSelf: 'flex-start', display: 'flex', gap: 3,
              padding: '12px 16px',
              background: 'var(--glass-bg-strong)',
              border: '1px solid var(--glass-border)',
              borderRadius: '12px 12px 12px 2px',
              backdropFilter: 'var(--glass-blur-sm)',
              WebkitBackdropFilter: 'var(--glass-blur-sm)',
            }}>
              <span /><span /><span />
            </div>
          )}
        </div>

        {/* Quick actions */}
        <div style={{
          display: 'flex', flexWrap: 'wrap', gap: 5,
          padding: '8px 12px',
          borderTop: '1px solid var(--glass-border)',
          flexShrink: 0,
        }}>
          {QUICK_ACTIONS.map((a) => (
            <button
              key={a.label}
              onClick={() => send(a.query)}
              style={{
                fontSize: 10.5, padding: '3px 10px',
                borderRadius: 20,
                border: '1px solid var(--glass-border)',
                background: 'var(--glass-bg)',
                backdropFilter: 'var(--glass-blur-sm)',
                WebkitBackdropFilter: 'var(--glass-blur-sm)',
                cursor: 'pointer', color: 'var(--muted)',
                fontFamily: 'var(--font)',
                transition: 'var(--transition-fast)',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--accent)'; (e.currentTarget as HTMLElement).style.borderColor = 'oklch(72% 0.20 145 / 0.4)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--muted)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--glass-border)'; }}
            >
              {a.label}
            </button>
          ))}
        </div>

        {/* Input */}
        <div style={{
          display: 'flex', gap: 7,
          padding: '10px 12px',
          borderTop: '1px solid var(--glass-border)',
          flexShrink: 0,
        }}>
          <input
            className="gl-input"
            style={{ flex: 1, fontSize: 12.5 }}
            placeholder="Posez une question..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send(input)}
            disabled={loading}
          />
          <button
            onClick={() => send(input)}
            disabled={loading || !input.trim()}
            style={{
              width: 34, height: 34, flexShrink: 0,
              borderRadius: 9,
              background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
              border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: 14,
              boxShadow: '0 3px 10px var(--accent-glow)',
              opacity: loading || !input.trim() ? 0.5 : 1,
              transition: 'var(--transition-fast)',
            }}
          >
            ↑
          </button>
        </div>
      </div>

      {/* FAB */}
      <button className="ai-fab" onClick={() => setOpen((o) => !o)} title="Agent IA">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3"/>
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M16.9 16.9l2.1 2.1M4.9 19.1l2.1-2.1M16.9 7.1l2.1-2.1"/>
        </svg>
      </button>
    </div>
  );
}
