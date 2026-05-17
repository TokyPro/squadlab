import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../lib/auth';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface ProviderInfo {
  name: string;
  label: string;
  configured: boolean;
  defaultModel: string;
  models: { id: string; label: string; description?: string; maxTokens?: number }[];
}

interface ProvidersResponse {
  providers: ProviderInfo[];
  default: string;
}

const QUICK_ACTIONS = [
  { label: '📊 Rapport global maintenant', query: 'Génère un rapport global pour maintenant' },
  { label: '⚠️ Projets en retard', query: 'Quels projets sont en retard ou bloqués ?' },
  { label: '👥 Qui est surchargé ?', query: 'Qui est surchargé cette semaine ?' },
  { label: '📈 Tendances S20', query: 'Montre les tendances de productivité des 4 dernières semaines' },
  { label: '🎯 Recommandations', query: 'Donne tes recommandations prioritaires pour cette semaine' },
];

function mdToJsx(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/_(.*?)_/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code style="font-family:var(--mono);font-size:11px;background:var(--bg);padding:1px 4px;border-radius:3px">$1</code>')
    .replace(/\n/g, '<br />');
}

export function AiView() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `**Bonjour !** Je suis votre agent IA Squad Lab.\n\nJe suis connecté à vos données en **lecture seule** et peux analyser :\n• L'état de vos projets et phases\n• La charge de l'équipe\n• Les jalons et blocages\n• Les tendances de productivité\n\nPosez-moi une question ou utilisez un bouton rapide ci-dessous.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<string>('anthropic');
  const [selectedModel, setSelectedModel] = useState<string>('claude-sonnet-4-6');
  const [currentProvider, setCurrentProvider] = useState<string>('');
  const [currentModel, setCurrentModel] = useState<string>('');
  const msgsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Fetch available providers on mount
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem('sl-access-token');
        const res = await fetch('/api/ai/providers', {
          headers: { Authorization: `Bearer ${token ?? ''}` },
        });
        if (res.ok) {
          const json = await res.json() as { success: boolean; data: ProvidersResponse };
          if (json.success && json.data?.providers) {
            setProviders(json.data.providers);
            const defaultName = json.data.default;
            const defaultP = json.data.providers.find((p) => p.name === defaultName) ?? json.data.providers[0];
            if (defaultP) {
              setSelectedProvider(defaultP.name);
              setSelectedModel(defaultP.defaultModel);
            }
          }
        }
      } catch { /* ignore */ }
    })();
  }, []);

  useEffect(() => {
    if (msgsRef.current) msgsRef.current.scrollTop = msgsRef.current.scrollHeight;
  }, [messages, loading]);

  // When provider changes, reset to its default model
  function handleProviderChange(name: string) {
    setSelectedProvider(name);
    const p = providers.find((pr) => pr.name === name);
    if (p) setSelectedModel(p.defaultModel);
  }

  async function send(msg: string) {
    if (!msg.trim() || loading || !user) return;
    setMessages((prev) => [...prev, { role: 'user', content: msg }]);
    setInput('');
    setLoading(true);
    setCurrentProvider(selectedProvider);
    setCurrentModel(selectedModel);

    try {
      const token = localStorage.getItem('sl-access-token');
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token ?? ''}` },
        body: JSON.stringify({
          message: msg,
          history: messages.slice(-8),
          provider: selectedProvider,
          model: selectedModel,
        }),
      });

      if (!res.ok || !res.body) throw new Error('Erreur API');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = '';
      setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        for (const line of chunk.split('\n').filter((l) => l.startsWith('data: '))) {
          try {
            const parsed = JSON.parse(line.slice(6)) as { text?: string; done?: boolean; meta?: { provider: string; model: string } };
            if (parsed.meta) {
              setCurrentProvider(parsed.meta.provider);
              setCurrentModel(parsed.meta.model);
            }
            if (parsed.text) {
              assistantText += parsed.text;
              setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = { role: 'assistant', content: assistantText };
                return updated;
              });
            }
          } catch { /* ignore parse errors for partial chunks */ }
        }
      }
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', content: "❌ Erreur de connexion à l'agent IA. Vérifiez votre connexion." }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  // Get the label of the currently selected provider
  const currentProviderLabel = providers.find((p) => p.name === selectedProvider)?.label ?? selectedProvider;
  const currentModelLabel = providers.find((p) => p.name === selectedProvider)?.models.find((m) => m.id === selectedModel)?.label ?? selectedModel;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 88px)' }}>
      {/* Messages */}
      <div ref={msgsRef} style={{ flex: 1, overflowY: 'auto', padding: '0 0 16px', display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 860, width: '100%', margin: '0 auto' }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexDirection: m.role === 'user' ? 'row-reverse' : 'row' }}>
            <div
              className="av"
              style={{ background: m.role === 'user' ? 'var(--accent2)' : 'var(--accent)', width: 28, height: 28, fontSize: 10, flexShrink: 0 }}
            >
              {m.role === 'user' ? (user?.avatarInitials ?? 'JD') : 'IA'}
            </div>
            <div
              style={{
                maxWidth: 640, padding: '10px 14px', borderRadius: 10, fontSize: 13, lineHeight: 1.6,
                background: m.role === 'user' ? 'var(--accent2)' : 'var(--surface)',
                color: m.role === 'user' ? '#fff' : 'var(--fg)',
                border: m.role === 'assistant' ? '1px solid var(--border)' : 'none',
              }}
              dangerouslySetInnerHTML={{ __html: mdToJsx(m.content) }}
            />
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <div className="av" style={{ background: 'var(--accent)', width: 28, height: 28, fontSize: 10 }}>IA</div>
            <div className="ai-typing" style={{ padding: '10px 14px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, display: 'flex', gap: 4 }}>
              <span /><span /><span />
            </div>
          </div>
        )}
      </div>

      {/* Bottom area */}
      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, maxWidth: 860, width: '100%', margin: '0 auto' }}>
        {/* Provider selector */}
        {providers.length > 0 && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10, fontSize: 12 }}>
            <span style={{ color: 'var(--muted)', fontWeight: 600 }}>Modèle :</span>
            <select
              value={selectedProvider}
              onChange={(e) => handleProviderChange(e.target.value)}
              disabled={loading}
              style={{
                padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)',
                background: 'var(--surface)', color: 'var(--fg)', fontSize: 12,
                fontFamily: 'var(--font)', cursor: 'pointer', outline: 'none',
              }}
            >
              {providers.map((p) => (
                <option key={p.name} value={p.name}>{p.label}</option>
              ))}
            </select>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              disabled={loading}
              style={{
                padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)',
                background: 'var(--surface)', color: 'var(--fg)', fontSize: 12,
                fontFamily: 'var(--font)', cursor: 'pointer', outline: 'none',
              }}
            >
              {providers.find((p) => p.name === selectedProvider)?.models.map((m) => (
                <option key={m.id} value={m.id} title={m.description}>{m.label}</option>
              ))}
            </select>
          </div>
        )}

        {/* Quick actions */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {QUICK_ACTIONS.map((a) => (
            <button
              key={a.label}
              onClick={() => send(a.query)}
              disabled={loading}
              style={{ fontSize: 11, padding: '4px 11px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface)', cursor: 'pointer', color: 'var(--muted)', fontFamily: 'var(--font)', transition: 'background .1s, color .1s' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--accent-bg)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--surface)'; (e.currentTarget as HTMLElement).style.color = 'var(--muted)'; }}
            >
              {a.label}
            </button>
          ))}
        </div>

        {/* Input row */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder="Posez une question... (Entrée pour envoyer, Shift+Entrée pour nouvelle ligne)"
            disabled={loading}
            rows={2}
            style={{ flex: 1, padding: '9px 13px', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--surface)', color: 'var(--fg)', fontFamily: 'var(--font)', fontSize: 13, resize: 'none', outline: 'none', lineHeight: 1.5 }}
          />
          <button
            onClick={() => send(input)}
            disabled={loading || !input.trim()}
            className="btn btn-primary"
            style={{ height: 54, width: 54, padding: 0, justifyContent: 'center', fontSize: 18, opacity: loading || !input.trim() ? .5 : 1 }}
          >
            ↑
          </button>
        </div>

        <div style={{ marginTop: 8, fontSize: 10, color: 'var(--muted)', fontFamily: 'var(--mono)', textAlign: 'center' }}>
          Agent IA · {currentProvider ? `${currentProviderLabel} · ${currentModelLabel}` : 'Sélectionnez un modèle'} · SELECT ONLY · 30 req/min
        </div>
      </div>
    </div>
  );
}
