import { useState, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

type ImportType = 'members' | 'projects';

interface ImportResult {
  created: number;
  updated?: number;
  errors: Array<{ row: number; error: string }>;
}

const MEMBERS_TEMPLATE =
  'name,email,role,hiredAt,skills\n' +
  'Marie Dupont,marie.dupont@example.com,MEMBER,2024-01-15,"React,TypeScript,Node.js"\n' +
  'Pierre Martin,p.martin@example.com,TEAM_LEAD,2023-06-01,"Go,PostgreSQL,Docker"';

const PROJECTS_TEMPLATE =
  'name,description,type,priority,status,leadEmail,startDate,endDate\n' +
  'Refonte API,Modernisation de l\'API backend,Software,HIGH,PLANNING,jean.dupont@squadlab.io,2026-01-01,2026-06-30\n' +
  'App Mobile,Application mobile cross-platform,Software,MEDIUM,IN_PROGRESS,alice.martin@squadlab.io,2025-09-01,2026-03-31';

const MEMBERS_FIELDS = [
  { name: 'name', required: true, desc: 'Nom complet' },
  { name: 'email', required: true, desc: 'Email — identifiant unique, clé d\'upsert' },
  { name: 'role', required: true, desc: 'MANAGER | TEAM_LEAD | MEMBER' },
  { name: 'hiredAt', required: false, desc: 'Date embauche YYYY-MM-DD (défaut: aujourd\'hui)' },
  { name: 'skills', required: false, desc: 'Compétences séparées par virgule, entre guillemets si >1' },
];

const PROJECTS_FIELDS = [
  { name: 'name', required: true, desc: 'Nom du projet' },
  { name: 'description', required: false, desc: 'Description courte' },
  { name: 'type', required: false, desc: 'Ex: Software, Infrastructure, Design (défaut: Software)' },
  { name: 'priority', required: true, desc: 'LOW | MEDIUM | HIGH | CRITICAL' },
  { name: 'status', required: false, desc: 'PLANNING | IN_PROGRESS | BLOCKED | … (défaut: PLANNING)' },
  { name: 'leadEmail', required: true, desc: 'Email du lead — doit exister en base' },
  { name: 'startDate', required: true, desc: 'Date début YYYY-MM-DD' },
  { name: 'endDate', required: true, desc: 'Date fin YYYY-MM-DD' },
];

function parseCsvRows(text: string): Record<string, string>[] {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim()
    .split('\n')
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitRow = (row: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '"') {
        if (inQuotes && row[i + 1] === '"') { current += '"'; i++; }
        else { inQuotes = !inQuotes; }
      } else if (ch === ',' && !inQuotes) {
        result.push(current); current = '';
      } else {
        current += ch;
      }
    }
    result.push(current);
    return result;
  };

  const headers = splitRow(lines[0]!).map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((line) => {
    const vals = splitRow(line);
    return Object.fromEntries(headers.map((h, i) => [h, (vals[i] ?? '').trim()]));
  });
}

export function ImportModal({ type, onClose }: { type: ImportType; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [csvText, setCsvText] = useState('');
  const [preview, setPreview] = useState<Record<string, string>[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isMembers = type === 'members';
  const title = isMembers ? 'Importer des membres' : 'Importer des projets';
  const endpoint = isMembers ? '/members/import' : '/projects/import';
  const queryKeys = isMembers ? [['members'], ['members', 'workload']] : [['projects']];
  const template = isMembers ? MEMBERS_TEMPLATE : PROJECTS_TEMPLATE;
  const fieldDefs = isMembers ? MEMBERS_FIELDS : PROJECTS_FIELDS;

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setCsvText(text);
      const rows = parseCsvRows(text);
      setTotalRows(rows.length);
      if (rows.length > 0) {
        setHeaders(Object.keys(rows[0]!));
        setPreview(rows.slice(0, 5));
      }
      setResult(null);
    };
    reader.readAsText(file, 'UTF-8');
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const downloadTemplate = () => {
    const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `template_${type}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async () => {
    if (!csvText) return;
    setLoading(true);
    try {
      const res = await api.post(endpoint, { csv: csvText });
      setResult(res.data.data as ImportResult);
      queryKeys.forEach((qk) => queryClient.invalidateQueries({ queryKey: qk }));
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        'Erreur serveur';
      setResult({ created: 0, errors: [{ row: 0, error: msg }] });
    } finally {
      setLoading(false);
    }
  };

  const reset = () => { setResult(null); setCsvText(''); setPreview([]); setHeaders([]); setTotalRows(0); };

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'oklch(0% 0 0 / .52)',
        zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="card"
        style={{ width: '100%', maxWidth: 640, maxHeight: '90vh', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>{title}</div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--muted)', lineHeight: 1, padding: '0 2px' }}
            aria-label="Fermer"
          >×</button>
        </div>

        {/* Format reference */}
        <div style={{ background: 'var(--bg)', borderRadius: 'var(--radius)', padding: '12px 14px', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--muted)', fontFamily: 'var(--mono)' }}>
              Format CSV requis
            </span>
            <button className="btn btn-ghost" style={{ fontSize: 11, padding: '3px 9px' }} onClick={downloadTemplate}>
              Télécharger le template
            </button>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse', fontFamily: 'var(--mono)' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '3px 8px', color: 'var(--muted)', fontWeight: 700, borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' }}>Colonne</th>
                  <th style={{ textAlign: 'left', padding: '3px 8px', color: 'var(--muted)', fontWeight: 700, borderBottom: '1px solid var(--border)' }}>Requis</th>
                  <th style={{ textAlign: 'left', padding: '3px 8px', color: 'var(--muted)', fontWeight: 700, borderBottom: '1px solid var(--border)' }}>Description</th>
                </tr>
              </thead>
              <tbody>
                {fieldDefs.map((f) => (
                  <tr key={f.name}>
                    <td style={{ padding: '4px 8px', fontWeight: 600, color: 'var(--fg)', whiteSpace: 'nowrap', borderBottom: '1px solid var(--border)' }}>{f.name}</td>
                    <td style={{ padding: '4px 8px', borderBottom: '1px solid var(--border)' }}>
                      <span className={f.required ? 'pill pill-red' : 'pill pill-muted'} style={{ fontSize: 10 }}>
                        {f.required ? 'oui' : 'non'}
                      </span>
                    </td>
                    <td style={{ padding: '4px 8px', color: 'var(--muted)', borderBottom: '1px solid var(--border)' }}>{f.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {isMembers && (
            <div style={{ marginTop: 8, fontSize: 10, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>
              Nouveaux membres: mot de passe initial <strong>squadlab2026</strong> — à changer après connexion.
            </div>
          )}
        </div>

        {/* Drop zone */}
        {!result && (
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: `2px dashed ${dragOver ? 'var(--accent)' : 'var(--border)'}`,
              borderRadius: 'var(--radius)',
              padding: '24px 16px',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'border-color .15s, background .15s',
              background: dragOver ? 'var(--accent-bg)' : undefined,
            }}
          >
            <div style={{ fontSize: 24, marginBottom: 6, pointerEvents: 'none' }}>📂</div>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4, pointerEvents: 'none' }}>
              {csvText ? `✓ Fichier chargé — ${totalRows} ligne${totalRows > 1 ? 's' : ''}` : 'Glisser un fichier CSV ici'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--mono)', pointerEvents: 'none' }}>
              {csvText ? 'Cliquer pour remplacer' : 'ou cliquer pour sélectionner'}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              style={{ display: 'none' }}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) { handleFile(f); e.target.value = ''; } }}
            />
          </div>
        )}

        {/* Preview */}
        {preview.length > 0 && !result && (
          <div>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--mono)', marginBottom: 6 }}>
              Aperçu — {totalRows} ligne{totalRows > 1 ? 's' : ''} détectée{totalRows > 1 ? 's' : ''}
              {totalRows > 5 && <span> (5 premières affichées)</span>}
            </div>
            <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
              <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse', fontFamily: 'var(--mono)' }}>
                <thead>
                  <tr style={{ background: 'var(--bg)' }}>
                    {headers.map((h) => (
                      <th key={h} style={{ textAlign: 'left', padding: '5px 10px', borderBottom: '1px solid var(--border)', color: 'var(--muted)', whiteSpace: 'nowrap', fontWeight: 700 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row, i) => (
                    <tr key={i} style={{ borderBottom: i < preview.length - 1 ? '1px solid var(--border)' : 'none' }}>
                      {headers.map((h) => (
                        <td key={h} style={{ padding: '5px 10px', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {row[h] ?? ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Result */}
        {result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <div className="card" style={{ flex: 1, padding: '12px 16px', textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent)', fontFamily: 'var(--mono)' }}>{result.created}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>créé{result.created !== 1 ? 's' : ''}</div>
              </div>
              {result.updated !== undefined && (
                <div className="card" style={{ flex: 1, padding: '12px 16px', textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent2)', fontFamily: 'var(--mono)' }}>{result.updated}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>mis à jour</div>
                </div>
              )}
              <div className="card" style={{ flex: 1, padding: '12px 16px', textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: result.errors.length > 0 ? 'var(--danger)' : 'var(--muted)', fontFamily: 'var(--mono)' }}>
                  {result.errors.length}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>erreur{result.errors.length !== 1 ? 's' : ''}</div>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div className="alert danger">
                <div>
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>Erreurs ({result.errors.length})</div>
                  {result.errors.slice(0, 6).map((e, i) => (
                    <div key={i} style={{ fontSize: 11, fontFamily: 'var(--mono)', paddingBottom: 3 }}>
                      {e.row > 0 && <span style={{ opacity: .7 }}>Ligne {e.row}: </span>}
                      {e.error}
                    </div>
                  ))}
                  {result.errors.length > 6 && (
                    <div style={{ fontSize: 11, fontFamily: 'var(--mono)', opacity: .7, marginTop: 3 }}>
                      +{result.errors.length - 6} erreur{result.errors.length - 6 > 1 ? 's' : ''} supplémentaire{result.errors.length - 6 > 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          {result ? (
            <>
              <button className="btn btn-ghost" onClick={reset}>Nouvel import</button>
              <button className="btn btn-primary" onClick={onClose}>Fermer</button>
            </>
          ) : (
            <>
              <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={!csvText || loading}
                style={{ opacity: !csvText || loading ? 0.6 : 1, cursor: !csvText || loading ? 'not-allowed' : 'pointer' }}
              >
                {loading ? 'Importation…' : 'Importer'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
