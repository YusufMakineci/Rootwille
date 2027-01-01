// Lobideki oyun ayarları: evre süreleri ve rol dağılımı. Yalnızca kurucu görür, oyuncular gelirken değiştirilebilir.
import { DURATIONS, ROLES } from '../config.js';
import { toggleAutoRoles, changeRoleCount, changeDuration } from '../game/host.js';
import { SPECIAL_ROLES, durationOf } from '../game/rules.js';
import { $, setHtml, showSendError, toggleHidden } from '../ui/dom.js';

const roleControlHtml = (role, count) => `
  <div class="role-control">
    <span class="mono" style="color:${ROLES[role].color};">${ROLES[role].short}</span>
    <div class="btn-row" style="gap:4px; flex-wrap:nowrap;">
      <button class="btn-chip" data-role="${role}" data-delta="-1">-</button>
      <span class="mono">${Number(count) || 0}</span>
      <button class="btn-chip" data-role="${role}" data-delta="1">+</button>
    </div>
  </div>
`;

const minutes = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const durationHtml = (phase, seconds) => `
  <div class="role-control">
    <span class="mono">${DURATIONS[phase].label}</span>
    <div class="btn-row" style="gap:6px; flex-wrap:nowrap;">
      <button class="btn-chip" data-phase="${phase}" data-step="-1">-</button>
      <span class="mono">${minutes(seconds)}</span>
      <button class="btn-chip" data-phase="${phase}" data-step="1">+</button>
    </div>
  </div>
`;

export function renderLobbySettings(room, host) {
  const { roleConfig } = room;
  toggleHidden('lobbySettings', !host);
  if (!host) return;
  setHtml($('durationControls'), Object.keys(DURATIONS).map(phase => durationHtml(phase, durationOf(room, phase))).join(''));
  $('btnRoleMode').textContent = roleConfig.auto ? 'OTOMATİK' : 'ELLE';
  toggleHidden('roleAutoInfo', !roleConfig.auto);
  toggleHidden('roleManual', roleConfig.auto);
  setHtml($('roleManual'), SPECIAL_ROLES.map(role => roleControlHtml(role, roleConfig[role])).join('') +
    `<div class="role-control"><span class="mono" style="color:${ROLES.ENGINEER.color};">${ROLES.ENGINEER.short}</span><span class="mono">kalanlar</span></div>`);
}

export function initLobbySettings() {
  const run = async (sending) => { if (!await sending) showSendError(); };
  $('durationControls').onclick = (e) => {
    const { phase, step } = e.target.dataset;
    if (phase) run(changeDuration(phase, Number(step)));
  };
  $('btnRoleMode').onclick = () => run(toggleAutoRoles());
  $('roleManual').onclick = (e) => {
    const { role, delta } = e.target.dataset;
    if (role) run(changeRoleCount(role, Number(delta)));
  };
}
