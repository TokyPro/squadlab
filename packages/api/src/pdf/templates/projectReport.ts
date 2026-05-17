import type { ProjectExportData } from '../../services/exportData.js';
import {
  pageShell, pill, progressBar, avatar, escHtml, fmtDate,
  statusPill, priorityPill, C,
} from './shared.js';

export function buildProjectReport(data: ProjectExportData): string {
  const sp = statusPill(data.status);
  const pp = priorityPill(data.priority);

  const milestones = data.phases.flatMap((ph) =>
    ph.milestones.map((m) => ({ ...m, phaseName: ph.name })),
  );

  const phasesHtml = data.phases.map((ph) => {
    const s = statusPill(ph.status);
    return `<tr class="no-break">
      <td>
        <div style="font-weight:600">${escHtml(ph.name)}</div>
        ${ph.description ? `<div style="font-size:10px;color:${C.muted};margin-top:2px">${escHtml(ph.description.slice(0, 80))}</div>` : ''}
      </td>
      <td>${pill(s.label, s.bg, s.color)}</td>
      <td style="white-space:nowrap;font-family:monospace;font-size:10.5px">S${ph.weekStart} → S${ph.weekEnd}</td>
      <td>
        <div style="display:flex;align-items:center;gap:8px">
          ${progressBar(ph.progressPct)}
          <span style="font-size:10px;font-family:monospace;white-space:nowrap;color:${C.muted}">${ph.progressPct}%</span>
        </div>
      </td>
      <td>
        ${ph.assignedMember
          ? `<div style="display:flex;align-items:center;gap:6px">${avatar(ph.assignedMember.avatarInitials, C.accent2, 22)}<span>${escHtml(ph.assignedMember.name)}</span></div>`
          : `<span style="color:${C.muted}">—</span>`}
      </td>
    </tr>`;
  }).join('');

  const milestonesHtml = milestones.length === 0
    ? `<div style="color:${C.muted};font-size:11px">Aucun jalon défini.</div>`
    : milestones.map((m) => {
        const ms = statusPill(m.status);
        return `<div class="no-break" style="display:flex;align-items:flex-start;gap:10px;padding:8px 0;border-bottom:1px solid ${C.border}">
          <div style="width:6px;height:6px;border-radius:50%;background:${m.isCritical ? C.danger : C.accent};margin-top:4px;flex-shrink:0"></div>
          <div style="flex:1">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:2px">
              <span style="font-weight:600;font-size:11.5px">${escHtml(m.name)}</span>
              ${m.isCritical ? `<span style="font-size:9px;background:${C.dangerBg};color:${C.danger};padding:1px 5px;border-radius:10px;font-weight:700">CRITIQUE</span>` : ''}
              ${pill(ms.label, ms.bg, ms.color)}
            </div>
            <div style="font-size:10px;color:${C.muted};font-family:monospace">Phase : ${escHtml(m.phaseName)} · Semaine ${m.weekPlanned}</div>
            ${m.successCriteria ? `<div style="font-size:10px;color:${C.fgLight};margin-top:2px">${escHtml(m.successCriteria.slice(0, 100))}</div>` : ''}
          </div>
        </div>`;
      }).join('');

  const allocationsHtml = data.allocations.length === 0
    ? `<div style="color:${C.muted};font-size:11px">Aucune allocation.</div>`
    : data.allocations.map((a) => `
        <div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid ${C.border}">
          ${avatar(a.member.avatarInitials, a.member.avatarColor, 28)}
          <div style="flex:1">
            <div style="font-weight:600">${escHtml(a.member.name)}</div>
            <div style="font-size:10px;color:${C.muted};font-family:monospace">${escHtml(a.member.role)}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:16px;font-weight:800;color:${C.accent};font-family:monospace">${a.allocationPct}%</div>
            ${progressBar(a.allocationPct)}
          </div>
        </div>`).join('');

  const body = `
    <!-- Project header card -->
    <div class="card no-break" style="margin-bottom:20px">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px">
        <div style="flex:1">
          <h1 style="margin-bottom:8px">${escHtml(data.name)}</h1>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
            ${pill(sp.label, sp.bg, sp.color)}
            ${pill(pp.label, pp.bg, pp.color)}
            <span style="font-size:10px;font-family:monospace;color:${C.muted};background:${C.surface};padding:2px 8px;border-radius:10px;border:1px solid ${C.border}">${escHtml(data.type)}</span>
          </div>
          ${data.description ? `<div style="font-size:12px;color:${C.fgLight};line-height:1.6;max-width:600px">${escHtml(data.description)}</div>` : ''}
        </div>
        <div style="text-align:right;flex-shrink:0;font-size:11px">
          <div style="margin-bottom:4px;font-family:monospace;color:${C.muted}">Début : <strong style="color:${C.fg}">${fmtDate(data.startDate)}</strong></div>
          <div style="margin-bottom:4px;font-family:monospace;color:${C.muted}">Fin : <strong style="color:${C.fg}">${fmtDate(data.endDate)}</strong></div>
          <div style="font-family:monospace;color:${C.muted}">Lead :
            <strong style="color:${C.fg}">${escHtml(data.lead.name)}</strong>
          </div>
        </div>
      </div>
      <!-- Global progress -->
      <div style="margin-top:14px">
        <div style="display:flex;justify-content:space-between;font-size:10px;color:${C.muted};margin-bottom:5px">
          <span>Progression globale</span>
          <span style="font-family:monospace;font-weight:700;color:${C.accent}">${data.progressPct}%</span>
        </div>
        ${progressBar(data.progressPct)}
      </div>
    </div>

    <!-- KPI row -->
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:20px">
      <div class="card" style="text-align:center">
        <div style="font-size:24px;font-weight:800;color:${C.accent2};font-family:monospace">${data.phases.length}</div>
        <div style="font-size:10px;color:${C.muted};text-transform:uppercase;letter-spacing:.06em">Phases</div>
      </div>
      <div class="card" style="text-align:center">
        <div style="font-size:24px;font-weight:800;color:${C.accent};font-family:monospace">${milestones.length}</div>
        <div style="font-size:10px;color:${C.muted};text-transform:uppercase;letter-spacing:.06em">Jalons</div>
      </div>
      <div class="card" style="text-align:center">
        <div style="font-size:24px;font-weight:800;color:${C.warn};font-family:monospace">${data.allocations.length}</div>
        <div style="font-size:10px;color:${C.muted};text-transform:uppercase;letter-spacing:.06em">Membres alloués</div>
      </div>
    </div>

    <!-- Phases table -->
    <h2>Phases du projet</h2>
    <div class="card" style="margin-bottom:20px;padding:0;overflow:hidden">
      <table>
        <thead><tr><th>Phase</th><th>Statut</th><th>Semaines</th><th style="min-width:120px">Progression</th><th>Assigné à</th></tr></thead>
        <tbody>${phasesHtml || '<tr><td colspan="5" style="text-align:center;color:' + C.muted + '">Aucune phase</td></tr>'}</tbody>
      </table>
    </div>

    <!-- Milestones -->
    <h2>Jalons</h2>
    <div class="card" style="margin-bottom:20px">
      ${milestonesHtml}
    </div>

    <!-- Team allocations -->
    <h2>Équipe allouée</h2>
    <div class="card">
      ${allocationsHtml}
    </div>
  `;

  return pageShell(
    data.name,
    `Rapport de projet · ${fmtDate(new Date())} · ${sp.label}`,
    body,
  );
}
