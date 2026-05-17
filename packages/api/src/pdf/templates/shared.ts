// ─── Brand colors (sRGB equivalents of OKLCH tokens) ───
export const C = {
  accent:     '#2dba6e',
  accentDim:  '#1f9454',
  accentBg:   '#e8faf1',
  accent2:    '#5b6ff5',
  accent2Bg:  '#eef0fe',
  warn:       '#d97706',
  warnBg:     '#fef3c7',
  danger:     '#dc2626',
  dangerBg:   '#fee2e2',
  success:    '#16a34a',
  muted:      '#6b7280',
  border:     '#e5e7eb',
  bg:         '#ffffff',
  surface:    '#f9fafb',
  fg:         '#111827',
  fgLight:    '#374151',
};

// ─── Status mappings ───────────────────────────────────
export function statusPill(status: string): { bg: string; color: string; label: string } {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    PLANNING:     { bg: C.accent2Bg,  color: C.accent2,  label: 'Planification' },
    IN_PROGRESS:  { bg: C.accentBg,   color: C.accent,   label: 'En cours'      },
    BLOCKED:      { bg: C.dangerBg,   color: C.danger,   label: 'Bloqué'        },
    DELIVERED:    { bg: C.accentBg,   color: C.success,  label: 'Livré'         },
    CANCELLED:    { bg: '#f3f4f6',    color: C.muted,    label: 'Annulé'        },
    TO_PLAN:      { bg: '#f3f4f6',    color: C.muted,    label: 'À planifier'   },
    COMPLETED:    { bg: C.accentBg,   color: C.success,  label: 'Complété'      },
    DELAYED:      { bg: C.warnBg,     color: C.warn,     label: 'Retardé'       },
    UPCOMING:     { bg: C.accent2Bg,  color: C.accent2,  label: 'À venir'       },
    REACHED:      { bg: C.accentBg,   color: C.success,  label: 'Atteint'       },
    POSTPONED:    { bg: C.warnBg,     color: C.warn,     label: 'Reporté'       },
    ACTIVE:       { bg: C.accentBg,   color: C.accent,   label: 'Actif'         },
    INACTIVE:     { bg: '#f3f4f6',    color: C.muted,    label: 'Inactif'       },
    LEAVE:        { bg: C.warnBg,     color: C.warn,     label: 'Congé'         },
  };
  return map[status] ?? { bg: '#f3f4f6', color: C.muted, label: status };
}

export function priorityPill(priority: string): { bg: string; color: string; label: string } {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    LOW:      { bg: '#f3f4f6',   color: C.muted,    label: 'Faible'   },
    MEDIUM:   { bg: C.accent2Bg, color: C.accent2,  label: 'Moyenne'  },
    HIGH:     { bg: C.warnBg,    color: C.warn,     label: 'Haute'    },
    CRITICAL: { bg: C.dangerBg,  color: C.danger,   label: 'Critique' },
  };
  return map[priority] ?? { bg: '#f3f4f6', color: C.muted, label: priority };
}

// ─── Progress bar HTML ─────────────────────────────────
export function progressBar(pct: number, color = C.accent): string {
  const clamped = Math.min(100, Math.max(0, pct));
  return `<div style="background:#e5e7eb;border-radius:4px;height:7px;overflow:hidden;width:100%">
    <div style="background:${color};height:100%;width:${clamped}%;border-radius:4px;transition:width 0.3s"></div>
  </div>`;
}

// ─── Pill HTML ─────────────────────────────────────────
export function pill(label: string, bg: string, color: string): string {
  return `<span style="display:inline-flex;align-items:center;gap:4px;background:${bg};color:${color};padding:2px 8px;border-radius:20px;font-size:10px;font-weight:600;font-family:monospace;white-space:nowrap">
    <span style="width:5px;height:5px;border-radius:50%;background:${color};display:inline-block;flex-shrink:0"></span>
    ${escHtml(label)}
  </span>`;
}

// ─── Avatar ────────────────────────────────────────────
export function avatar(initials: string, color: string, size = 28): string {
  const safe = okToHex(color);
  return `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${safe};display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:${Math.round(size * 0.38)}px;font-weight:800;font-family:monospace;flex-shrink:0">${escHtml(initials)}</div>`;
}

// ─── Escape HTML ───────────────────────────────────────
export function escHtml(s: unknown): string {
  return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ─── Convert OKLCH color strings to a safe hex fallback ─
const OKLCH_PALETTE: Record<string, string> = {
  'oklch(52% 0.18 255)': '#5b6ff5',
  'oklch(50% 0.16 145)': '#2dba6e',
  'oklch(62% 0.16 55)':  '#d97706',
  'oklch(52% 0.18 22)':  '#dc2626',
  'oklch(55% 0.20 280)': '#7c3aed',
  'oklch(60% 0.22 180)': '#0891b2',
  'oklch(58% 0.18 320)': '#db2777',
};

export function okToHex(color: string): string {
  return OKLCH_PALETTE[color.trim()] ?? color;
}

// ─── Date formatting ───────────────────────────────────
export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ─── Shared PDF base styles ────────────────────────────
export const BASE_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-size: 12px;
    line-height: 1.55;
    color: ${C.fg};
    background: ${C.bg};
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page { padding: 0; }
  h1 { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; color: ${C.fg}; }
  h2 { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; color: ${C.muted}; margin-bottom: 10px; margin-top: 22px; }
  h3 { font-size: 12px; font-weight: 700; color: ${C.fg}; margin-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; }
  th {
    background: ${C.surface}; font-size: 10px; font-weight: 700; color: ${C.muted};
    text-transform: uppercase; letter-spacing: 0.07em; padding: 7px 10px;
    text-align: left; border-bottom: 1px solid ${C.border}; white-space: nowrap;
  }
  td { padding: 8px 10px; border-bottom: 1px solid ${C.border}; font-size: 11.5px; vertical-align: middle; }
  tr:last-child td { border-bottom: none; }
  .card {
    background: ${C.surface}; border: 1px solid ${C.border};
    border-radius: 8px; padding: 14px;
  }
  @media print {
    .no-break { page-break-inside: avoid; }
    h2 { page-break-after: avoid; }
  }
`;

// ─── Page wrapper with header + footer ────────────────
export function pageShell(title: string, subtitle: string, body: string, generatedAt = new Date()): string {
  const dateStr = generatedAt.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const timeStr = generatedAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escHtml(title)}</title>
  <style>${BASE_CSS}</style>
</head>
<body>
  <div class="page">
    <!-- Header -->
    <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:14px;border-bottom:2px solid ${C.accent};margin-bottom:20px">
      <div style="display:flex;align-items:center;gap:10px">
        <div style="width:36px;height:36px;background:linear-gradient(135deg,${C.accent},${C.accentDim});border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:#fff;font-family:monospace;flex-shrink:0">SL</div>
        <div>
          <div style="font-size:16px;font-weight:800;letter-spacing:-0.02em">${escHtml(title)}</div>
          ${subtitle ? `<div style="font-size:10px;color:${C.muted};font-family:monospace">${escHtml(subtitle)}</div>` : ''}
        </div>
      </div>
      <div style="text-align:right;font-size:10px;color:${C.muted};font-family:monospace">
        <div>Généré le ${dateStr}</div>
        <div>à ${timeStr} · Squad Lab v1.0</div>
      </div>
    </div>

    <!-- Body -->
    ${body}

    <!-- Footer -->
    <div style="margin-top:30px;padding-top:12px;border-top:1px solid ${C.border};font-size:10px;color:${C.muted};font-family:monospace;display:flex;justify-content:space-between">
      <span>Squad Lab — Gestion de Production</span>
      <span>Confidentiel · Usage interne uniquement</span>
    </div>
  </div>
</body>
</html>`;
}
