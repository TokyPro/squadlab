import type { PlanningExportData } from '../../services/exportData.js';
import { escHtml, C, statusPill, okToHex } from './shared.js';

function phaseColor(status: string): string {
  const map: Record<string, string> = {
    COMPLETED:   C.accent,
    IN_PROGRESS: C.accent2,
    BLOCKED:     C.danger,
    DELAYED:     C.warn,
    TO_PLAN:     '#9ca3af',
  };
  return map[status] ?? C.accent2;
}

export function buildPlanningReport(data: PlanningExportData): string {
  const totalWeeks = data.weekTo - data.weekFrom + 1;
  const cellW = Math.max(40, Math.floor(900 / totalWeeks));

  // Week headers
  const weekHeaders = Array.from({ length: totalWeeks }, (_, i) => {
    const w = data.weekFrom + i;
    return `<th style="min-width:${cellW}px;max-width:${cellW}px;text-align:center;font-family:monospace;font-size:9px;padding:5px 2px;white-space:nowrap;${w === getCurrentWeek() ? `background:${C.accentBg};color:${C.accent}` : ''}">S${w}</th>`;
  }).join('');

  // Project rows
  const projectRows = data.projects.map((proj) => {
    const sp = statusPill(proj.status);
    const cells = Array.from({ length: totalWeeks }, (_, i) => {
      const week = data.weekFrom + i;
      // Find phases overlapping this week
      const phasesInWeek = proj.phases.filter((ph) => ph.weekStart <= week && ph.weekEnd >= week);
      const cell = phasesInWeek.length
        ? `<div style="height:20px;background:${phaseColor(phasesInWeek[0]!.status)};border-radius:2px;opacity:0.85;display:flex;align-items:center;justify-content:center;font-size:8px;color:#fff;font-weight:700;overflow:hidden;white-space:nowrap;padding:0 2px" title="${escHtml(phasesInWeek.map((p) => p.name).join(', '))}"></div>`
        : '';
      return `<td style="padding:2px;vertical-align:middle">${cell}</td>`;
    }).join('');

    return `<tr>
      <td style="white-space:nowrap;font-size:11px;font-weight:600;padding:4px 8px;min-width:160px;max-width:200px;overflow:hidden;text-overflow:ellipsis">
        <div style="display:flex;align-items:center;gap:6px">
          <div style="width:6px;height:6px;border-radius:50%;background:${sp.color};flex-shrink:0"></div>
          <span title="${escHtml(proj.name)}">${escHtml(proj.name.length > 22 ? proj.name.slice(0, 22) + '…' : proj.name)}</span>
        </div>
      </td>
      <td style="text-align:center;padding:4px 6px;font-family:monospace;font-size:10px;color:${C.accent};font-weight:700">${proj.progressPct}%</td>
      ${cells}
    </tr>`;
  }).join('');

  // Legend
  const legendItems = [
    { color: C.accent,   label: 'Complété' },
    { color: C.accent2,  label: 'En cours' },
    { color: C.warn,     label: 'Retardé' },
    { color: C.danger,   label: 'Bloqué' },
    { color: '#9ca3af',  label: 'À planifier' },
  ];
  const legend = legendItems.map((l) =>
    `<span style="display:inline-flex;align-items:center;gap:5px;margin-right:14px;font-size:10px">
      <span style="width:14px;height:7px;border-radius:2px;background:${l.color};display:inline-block"></span>
      ${l.label}
    </span>`
  ).join('');

  const body = `
    <div style="margin-bottom:14px;display:flex;align-items:center;justify-content:space-between">
      <div style="font-size:11px;color:${C.muted}">
        Semaines <strong style="color:${C.fg}">${data.weekFrom}</strong> à <strong style="color:${C.fg}">${data.weekTo}</strong> · Année ${data.year} · ${data.projects.length} projets
      </div>
      <div>${legend}</div>
    </div>

    <div style="overflow-x:auto">
      <table style="width:100%;border-collapse:collapse">
        <thead>
          <tr>
            <th style="text-align:left;padding:6px 8px;min-width:160px;font-size:10px">Projet</th>
            <th style="text-align:center;padding:6px;font-size:10px;white-space:nowrap">Prog.</th>
            ${weekHeaders}
          </tr>
        </thead>
        <tbody>${projectRows || '<tr><td colspan="20" style="text-align:center;color:' + C.muted + ';padding:20px">Aucun projet actif sur cette période</td></tr>'}</tbody>
      </table>
    </div>

    <!-- Phase detail below -->
    <h2 style="margin-top:24px">Détail des phases</h2>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      ${data.projects.slice(0, 8).map((proj) => `
        <div class="card no-break" style="padding:10px">
          <div style="font-weight:700;font-size:11.5px;margin-bottom:6px">${escHtml(proj.name)}</div>
          ${proj.phases.length === 0
            ? `<div style="font-size:10px;color:${C.muted}">Aucune phase sur la période</div>`
            : proj.phases.map((ph) => {
                const c = phaseColor(ph.status);
                return `<div style="display:flex;align-items:center;gap:6px;margin-bottom:3px">
                  <div style="width:8px;height:8px;border-radius:2px;background:${c};flex-shrink:0"></div>
                  <div style="font-size:10px;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(ph.name)}</div>
                  <div style="font-size:9px;font-family:monospace;color:${C.muted}">S${ph.weekStart}→S${ph.weekEnd}</div>
                  <div style="font-size:9px;font-family:monospace;color:${c};font-weight:700">${ph.progressPct}%</div>
                </div>`;
              }).join('')}
        </div>`).join('')}
    </div>
  `;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Planning Gantt — Squad Lab</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 12px;
      color: ${C.fg};
      background: ${C.bg};
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .card { background:${C.surface};border:1px solid ${C.border};border-radius:8px;padding:14px; }
    table { width:100%;border-collapse:collapse; }
    th { background:${C.surface};font-size:10px;font-weight:700;color:${C.muted};text-transform:uppercase;letter-spacing:.07em;padding:7px 4px;text-align:left;border-bottom:1px solid ${C.border}; }
    td { border-bottom:1px solid ${C.border}; }
    tr:last-child td { border-bottom:none; }
    h2 { font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:${C.muted};margin-bottom:8px; }
    @media print { .no-break { page-break-inside:avoid; } }
  </style>
</head>
<body style="padding:14px">
  <!-- Header -->
  <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:12px;border-bottom:2px solid ${C.accent};margin-bottom:16px">
    <div style="display:flex;align-items:center;gap:10px">
      <div style="width:32px;height:32px;background:linear-gradient(135deg,${C.accent},${C.accentDim});border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#fff;font-family:monospace">SL</div>
      <div>
        <div style="font-size:15px;font-weight:800">Planning Gantt</div>
        <div style="font-size:10px;color:${C.muted};font-family:monospace">Squad Lab · Vue d'ensemble des projets</div>
      </div>
    </div>
    <div style="font-size:10px;color:${C.muted};font-family:monospace;text-align:right">
      <div>Généré le ${new Date().toLocaleDateString('fr-FR')}</div>
      <div>Semaines ${data.weekFrom}–${data.weekTo} · ${data.year}</div>
    </div>
  </div>
  ${body}
  <div style="margin-top:20px;padding-top:10px;border-top:1px solid ${C.border};font-size:9px;color:${C.muted};font-family:monospace;display:flex;justify-content:space-between">
    <span>Squad Lab — Planning Gantt</span>
    <span>Confidentiel · Usage interne</span>
  </div>
</body>
</html>`;
}

function getCurrentWeek(): number {
  const now = new Date();
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}
