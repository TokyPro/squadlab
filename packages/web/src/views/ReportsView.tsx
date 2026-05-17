import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

interface Report {
  id: string;
  type: string;
  weekNumber: number;
  year: number;
  title: string;
  aiSummary: string;
  emailSentAt: string | null;
  createdAt: string;
}

const TYPE_LABELS: Record<string, string> = {
  WEEKLY_AUTO: 'Auto. hebdo',
  AD_HOC: 'Ad hoc',
  MEMBER_PERFORMANCE: 'Performance',
};
const TYPE_PILL: Record<string, string> = {
  WEEKLY_AUTO: 'pill-blue',
  AD_HOC: 'pill-green',
  MEMBER_PERFORMANCE: 'pill-orange',
};

export function ReportsView() {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{ data: Report[] }>({
    queryKey: ['reports'],
    queryFn: () => api.get('/reports').then((r) => r.data),
  });

  const reports = data?.data ?? [];

  async function handleGenerate() {
    setGenerating(true);
    setError(null);
    try {
      const response = await api.post('/reports/generate', {}, { responseType: 'blob' });
      const contentType = response.headers['content-type'] as string ?? '';
      const blob = new Blob([response.data as BlobPart], { type: contentType });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      await queryClient.invalidateQueries({ queryKey: ['reports'] });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erreur lors de la génération';
      setError(msg);
    } finally {
      setGenerating(false);
    }
  }

  function handleDownload(report: Report) {
    const url = `/api/reports/${report.id}/download`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `rapport-squad-lab-S${report.weekNumber}-${report.year}.html`;
    a.click();
  }

  return (
    <>
      <div className="section-hd" style={{ marginBottom: 20 }}>
        <div>
          <div className="section-title" style={{ marginBottom: 4 }}>
            Rapports <span className="section-count">{reports.length}</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>
            Générés par Claude AI · SELECT ONLY
          </div>
        </div>
        <button
          className="btn btn-primary"
          onClick={handleGenerate}
          disabled={generating}
          style={{ opacity: generating ? 0.7 : 1 }}
        >
          {generating ? '⏳ Génération...' : '+ Générer rapport'}
        </button>
      </div>

      {error && (
        <div className="alert danger" style={{ marginBottom: 16 }}>
          <span>🔴</span>
          <div><strong>Erreur</strong> — {error}</div>
        </div>
      )}

      {/* Info card */}
      <div className="card" style={{ marginBottom: 20, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
        <div style={{ fontSize: 24, flexShrink: 0 }}>📊</div>
        <div>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>Rapports hebdomadaires IA</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6 }}>
            Les rapports sont générés automatiquement chaque lundi à 08h00 (heure Paris) par l'IA Claude.
            Ils analysent la charge d'équipe, l'avancement des projets, les jalons critiques et formulent
            des recommandations prioritaires. Vous pouvez également générer un rapport ad hoc à tout moment.
          </div>
        </div>
      </div>

      {isLoading ? (
        <div style={{ color: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 12, padding: 20 }}>Chargement...</div>
      ) : reports.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--muted)' }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>📋</div>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Aucun rapport</div>
          <div style={{ fontSize: 11, fontFamily: 'var(--mono)' }}>Générez votre premier rapport avec le bouton ci-dessus.</div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Titre</th>
                <th>Type</th>
                <th>Semaine</th>
                <th>Résumé IA</th>
                <th>Email envoyé</th>
                <th>Date création</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 600, fontSize: 12 }}>{r.title}</td>
                  <td>
                    <span className={`pill ${TYPE_PILL[r.type] ?? 'pill-muted'}`}>
                      {TYPE_LABELS[r.type] ?? r.type}
                    </span>
                  </td>
                  <td className="mono" style={{ fontSize: 11 }}>S{r.weekNumber} · {r.year}</td>
                  <td style={{ maxWidth: 260, fontSize: 11, color: 'var(--muted)' }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.aiSummary || '—'}
                    </div>
                  </td>
                  <td>
                    {r.emailSentAt ? (
                      <span className="pill pill-green">Envoyé</span>
                    ) : (
                      <span className="pill pill-muted">Non envoyé</span>
                    )}
                  </td>
                  <td className="mono" style={{ fontSize: 11 }}>
                    {new Date(r.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </td>
                  <td>
                    <button
                      className="btn btn-ghost"
                      style={{ fontSize: 10, padding: '3px 8px' }}
                      onClick={() => handleDownload(r)}
                    >
                      ↓ Télécharger
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
