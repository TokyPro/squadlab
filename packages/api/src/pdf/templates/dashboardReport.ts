import type { DashboardExportData } from '../../services/exportData.js';
import { pageShell, pill, progressBar, avatar, escHtml, statusPill, C } from './shared.js';

function kpiCard(label: string, value: string | number, color: string, delta?: string): string {
  return `
    <div class="card" style="position:relative;overflow:hidden">
      <div style="position:absolute;left:0;top:0;width:4px;height:100%;background:${color}"></div>
      <div style="padding-left:6px">
        <div style="font-size:9.5px;color:${C.muted};text-transform:uppercase;letter-spacing:.07em;font-family:monospace;margin-bottom:6px">${escHtml(label)}</div>
        <div style="font-size:28px;font-weight:800;color:${color};font-family:monospace;line-height:1">${escHtml(String(value))}</div>
        ${delta ? `<div style="font-size:10px;color:${C.muted};font-family:monospace;margin-top:5px">${escHtml(delta)}</div>` : ''}
      </div>
    </div>`;
}

export function buildDashboardReport(data: DashboardExportData): string {
  const kpis = data.kpis;

  const kpiGrid = `
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:20px">
      ${kpiCard('Membres actifs',    kpis.activeMembers,          C.accent2, `sur ${kpis.maxMembers} max`)}
      ${kpiCard('Projets en cours',  kpis.activeProjects,         C.accent,  `${kpis.deliveredProjects} livrés · ${kpis.delayedProjects} retardés`)}
      ${kpiCard('Tâches complétées', kpis.completedTasksThisWeek, C.warn,    'cette semaine')}
      ${kpiCard('Alertes critiques', kpis.criticalAlerts,         C.danger,  'jalons en retard')}
    </div>`;

  const alertsHtml = data.alerts.length === 0
    ? `<div style="color:${C.muted};font-size:11px;padding:10px 0">Aucune alerte active.</div>`
    : data.alerts.map((a) => {
        const colors: Record<string, { bg: string; color: string }> = {
          danger: { bg: C.dangerBg, color: C.danger },
          warn:   { bg: C.warnBg,   color: C.warn },
          info:   { bg: C.accent2Bg,color: C.accent2 },
        };
        const { bg, color } = colors[a.type] ?? { bg: C.surface, color: C.muted };
        return `<div style="display:flex;gap:8px;padding:8px 10px;border-radius:6px;background:${bg};border:1px solid ${color}20;margin-bottom:6px">
          <span style="font-size:11px;color:${color};flex-shrink:0">●</span>
          <div><strong style="color:${color}">${escHtml(a.title)}</strong> — <span style="font-size:11px">${escHtml(a.message)}</span></div>
        </div>`;
      }).join('');

  const projectsHtml = data.topProjects.map((p) => {
    const sp = statusPill(p.status);
    return `<div class="no-break" style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid ${C.border}">
      ${avatar(p.lead.avatarInitials, p.lead.avatarColor, 26)}
      <div style="flex:1;min-width:0">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px">
          <span style="font-weight:600;font-size:12px">${escHtml(p.name)}</span>
          ${pill(sp.label, sp.bg, sp.color)}
        </div>
        ${progressBar(p.progressPct)}
      </div>
      <div style="font-size:14px;font-weight:800;color:${C.accent};font-family:monospace;flex-shrink:0">${p.progressPct}%</div>
    </div>`;
  }).join('');

  const workloadHtml = data.workload.map((m) => {
    const color = m.workloadPct >= 90 ? C.danger : m.workloadPct >= 75 ? C.warn : C.accent;
    return `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid ${C.border}">
      ${avatar(m.avatarInitials, m.avatarColor, 24)}
      <div style="width:100px;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(m.name)}</div>
      <div style="flex:1">${progressBar(m.workloadPct, color)}</div>
      <div style="font-size:11px;font-family:monospace;font-weight:700;color:${color};width:34px;text-align:right">${m.workloadPct}%</div>
      <div style="font-size:9.5px;color:${C.muted};font-family:monospace;width:50px;text-align:right">${m.hoursWorked}h</div>
    </div>`;
  }).join('');

  const body = `
    ${kpiGrid}

    <!-- Two column layout -->
    <div style="display:grid;grid-template-columns:3fr 2fr;gap:16px;margin-bottom:16px">
      <!-- Alerts -->
      <div>
        <h2>Alertes actives ${data.alerts.length ? `<span style="font-size:10px;background:${C.dangerBg};color:${C.danger};padding:1px 7px;border-radius:10px;font-weight:700;text-transform:none;letter-spacing:0">${data.alerts.length}</span>` : ''}</h2>
        ${alertsHtml}
      </div>
      <!-- Workload -->
      <div>
        <h2>Charge de l'équipe · Semaine ${data.weekNumber}</h2>
        <div class="card" style="padding:10px">
          ${workloadHtml || `<div style="color:${C.muted};font-size:11px">Aucune donnée de charge.</div>`}
        </div>
      </div>
    </div>

    <!-- Top Projects -->
    <h2>Projets actifs — Top ${data.topProjects.length}</h2>
    <div class="card">
      ${projectsHtml || `<div style="color:${C.muted};font-size:11px">Aucun projet actif.</div>`}
    </div>
  `;

  return pageShell(
    'Rapport Dashboard',
    `Semaine ${data.weekNumber} · ${data.year} · Vue synthétique`,
    body,
    data.generatedAt,
  );
}
