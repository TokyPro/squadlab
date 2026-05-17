import type { MemberExportData } from '../../services/exportData.js';
import {
  pageShell, pill, progressBar, avatar, escHtml, fmtDate,
  statusPill, C,
} from './shared.js';

function roleLabel(role: string): string {
  const map: Record<string, string> = { MANAGER: 'Manager', TEAM_LEAD: 'Tech Lead', MEMBER: 'Membre' };
  return map[role] ?? role;
}

function workloadColor(pct: number): string {
  if (pct >= 90) return C.danger;
  if (pct >= 75) return C.warn;
  return C.accent;
}

export function buildTeamReport(members: MemberExportData[]): string {
  const active = members.filter((m) => m.status === 'ACTIVE').length;
  const avgWorkload = members.length
    ? Math.round(members.reduce((s, m) => s + m.currentWorkload, 0) / members.length)
    : 0;
  const overloaded = members.filter((m) => m.currentWorkload >= 90).length;

  const kpiRow = `
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:20px">
      <div class="card" style="text-align:center">
        <div style="font-size:28px;font-weight:800;color:${C.accent2};font-family:monospace">${members.length}</div>
        <div style="font-size:10px;color:${C.muted};text-transform:uppercase;letter-spacing:.06em">Membres total</div>
      </div>
      <div class="card" style="text-align:center">
        <div style="font-size:28px;font-weight:800;color:${C.accent};font-family:monospace">${active}</div>
        <div style="font-size:10px;color:${C.muted};text-transform:uppercase;letter-spacing:.06em">Actifs</div>
      </div>
      <div class="card" style="text-align:center">
        <div style="font-size:28px;font-weight:800;color:${C.warn};font-family:monospace">${avgWorkload}%</div>
        <div style="font-size:10px;color:${C.muted};text-transform:uppercase;letter-spacing:.06em">Charge moyenne</div>
      </div>
      <div class="card" style="text-align:center">
        <div style="font-size:28px;font-weight:800;color:${C.danger};font-family:monospace">${overloaded}</div>
        <div style="font-size:10px;color:${C.muted};text-transform:uppercase;letter-spacing:.06em">Surchargés (≥90%)</div>
      </div>
    </div>`;

  const membersHtml = members.map((m) => {
    const s = statusPill(m.status);
    const wc = workloadColor(m.currentWorkload);
    const skillsHtml = m.skills.slice(0, 8).map((sk) =>
      `<span style="font-size:9.5px;font-family:monospace;background:${C.surface};border:1px solid ${C.border};color:${C.fgLight};padding:1px 6px;border-radius:4px">${escHtml(sk)}</span>`
    ).join(' ');

    return `
      <div class="card no-break" style="margin-bottom:12px">
        <div style="display:flex;align-items:flex-start;gap:14px">
          ${avatar(m.avatarInitials, m.avatarColor, 44)}
          <div style="flex:1">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
              <span style="font-size:14px;font-weight:800">${escHtml(m.name)}</span>
              <span style="font-size:10px;font-family:monospace;color:${C.muted}">${roleLabel(m.role)}</span>
              ${pill(s.label, s.bg, s.color)}
            </div>
            <div style="font-size:10px;color:${C.muted};font-family:monospace;margin-bottom:8px">
              ${escHtml(m.email)} · Depuis ${fmtDate(m.hiredAt)}
            </div>
            <!-- Skills -->
            ${m.skills.length ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px">${skillsHtml}</div>` : ''}
            <!-- Workload + stats -->
            <div style="display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center">
              <div>
                <div style="display:flex;justify-content:space-between;font-size:10px;margin-bottom:4px">
                  <span style="color:${C.muted}">Charge cette semaine</span>
                  <span style="font-family:monospace;font-weight:700;color:${wc}">${m.currentWorkload}%</span>
                </div>
                ${progressBar(m.currentWorkload, wc)}
              </div>
              <div style="display:flex;gap:12px;font-size:10px;font-family:monospace;text-align:center">
                <div>
                  <div style="font-size:16px;font-weight:800;color:${C.accent2}">${m.hoursWorked}h</div>
                  <div style="color:${C.muted}">Heures</div>
                </div>
                <div>
                  <div style="font-size:16px;font-weight:800;color:${C.accent}">${m.tasksCompleted}</div>
                  <div style="color:${C.muted}">Tâches</div>
                </div>
                <div>
                  <div style="font-size:16px;font-weight:800;color:${C.warn}">${m.projects.length}</div>
                  <div style="color:${C.muted}">Projets</div>
                </div>
              </div>
            </div>
            ${m.projects.length ? `<div style="margin-top:8px;font-size:10px;color:${C.muted}">Projets actifs : <strong style="color:${C.fg}">${m.projects.map(escHtml).join(' · ')}</strong></div>` : ''}
          </div>
        </div>
      </div>`;
  }).join('');

  const body = `${kpiRow}<h2>Membres de l'équipe</h2>${membersHtml}`;

  const now = new Date();
  return pageShell(
    'Rapport Équipe',
    `${members.length} membre${members.length > 1 ? 's' : ''} · Semaine en cours · ${now.toLocaleDateString('fr-FR')}`,
    body,
  );
}
