import { DISCUSS_MINUTES, MAX_NAME, ROLES } from '../config.js';
import { state, randomRoomCode } from '../state.js';
import { SPECIAL_ROLES } from '../game/rules.js';
import { $, setHtml, showToast, readRoomCode, toggleHidden } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';
import { checkSecure } from './session.js';

function roleControlHtml(role) {
  return `
    <div class="role-control">
      <span>${ROLES[role].short}</span>
      <div>
        <button class="btn-chip" data-role="${role}" data-delta="-1" aria-label="${ROLES[role].short} azalt">−</button>
        <span>${state.customRoles[role]}</span>
        <button class="btn-chip" data-role="${role}" data-delta="1" aria-label="${ROLES[role].short} artır">+</button>
      </div>
    </div>
  `;
}

// Oyuncu sayısı henüz belli olmadığından kesin dağılım lobide gösterilir.
function renderRoleControls() {
  const { auto } = state.customRoles;
  $('btnRoleMode').textContent = auto ? 'Otomatik' : 'Elle';
  toggleHidden('roleAutoInfo', !auto);
  toggleHidden('roleManual', auto);
  setHtml($('roleManual'), SPECIAL_ROLES.map(roleControlHtml).join('') +
    `<div class="role-control"><span>${ROLES.ENGINEER.short}</span><span>kalan herkes</span></div>`);
}

function renderHostPlays() {
  $('btnHostPlays').textContent = state.hostPlays ? 'Ben de oynuyorum' : 'Sadece yönetiyorum';
  toggleHidden('inputHostName', !state.hostPlays);
}

const renderDiscussTime = () => { $('btnDiscussTime').textContent = `${state.discussMinutes} dakika`; };

export function initHostSetup({ onReady }) {
  $('btnCreateRoom').onclick = () => {
    $('inputHostCode').value = state.roomCode;
    renderRoleControls();
    renderHostPlays();
    renderDiscussTime();
    showScreen('screenHostSetup');
  };

  $('btnRandCode').onclick = () => {
    state.roomCode = randomRoomCode();
    $('inputHostCode').value = state.roomCode;
  };

  $('btnHostPlays').onclick = () => {
    state.hostPlays = !state.hostPlays;
    renderHostPlays();
  };

  $('btnDiscussTime').onclick = () => {
    const next = DISCUSS_MINUTES.indexOf(state.discussMinutes) + 1;
    state.discussMinutes = DISCUSS_MINUTES[next % DISCUSS_MINUTES.length];
    renderDiscussTime();
  };

  $('btnRoleMode').onclick = () => {
    state.customRoles.auto = !state.customRoles.auto;
    renderRoleControls();
  };
  $('roleManual').onclick = (e) => {
    const { role, delta } = e.target.dataset;
    if (!role) return;
    state.customRoles[role] = Math.max(role === 'HACKER' ? 1 : 0, state.customRoles[role] + Number(delta));
    renderRoleControls();
  };

  $('btnCreateRoomSubmit').onclick = () => {
    const code = readRoomCode('inputHostCode');
    if (!code) return showToast('4 haneli oda kodu gir!');
    if (!checkSecure()) return;
    state.roomCode = code;
    state.myName = $('inputHostName').value.trim().slice(0, MAX_NAME) || 'Kurucu';
    state.roleMode = 'host';
    onReady();
  };
}
