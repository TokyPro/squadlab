import { useState } from 'react';
import { exportPdf } from '../../lib/exportPdf';

interface Props {
  url: string;
  filename: string;
  label?: string;
  size?: 'sm' | 'md';
}

export function ExportPdfButton({ url, filename, label = 'Exporter PDF', size = 'md' }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  async function handleClick() {
    setError(null);
    setLoading(true);
    try {
      await exportPdf({ url, filename });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l\'export PDF');
    } finally {
      setLoading(false);
    }
  }

  const isSmall = size === 'sm';

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 4 }}>
      <button
        className="btn btn-ghost"
        onClick={handleClick}
        disabled={loading}
        style={{
          fontSize: isSmall ? 10.5 : 12,
          padding: isSmall ? '4px 10px' : '6px 12px',
          gap: 5,
          opacity: loading ? 0.65 : 1,
        }}
      >
        {loading ? (
          <>
            <span style={{ width: 11, height: 11, border: '2px solid currentColor', borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite', flexShrink: 0 }} />
            Génération...
          </>
        ) : (
          <>
            <svg width={isSmall ? 11 : 13} height={isSmall ? 11 : 13} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 2h7l3 3v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zm7-1v3h3M8 7v5M5.5 9.5 8 12l2.5-2.5" />
            </svg>
            {label}
          </>
        )}
      </button>
      {error && (
        <div style={{ fontSize: 10.5, color: 'var(--danger)', fontFamily: 'var(--mono)', maxWidth: 200 }}>
          {error}
        </div>
      )}
    </div>
  );
}
