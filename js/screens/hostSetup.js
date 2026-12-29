import { MIN_PLAYERS } from '../config.js';
import { state, randomRoomCode } from '../state.js';
import { getRoleDist } from '../game/rules.js';
import { $, showToast, readRoomCode } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';

function renderRoleControls(n) {
  const d = getRoleDist(n, state.customRoles);
  $('cntImp').textContent = d.hackers;
  $('cntDoc').textContent = d.antivirus;
  $('cntAna').textContent = d.analyst;
  $('cntCrew').textContent = d.engineers;
}

function adjustRole(key, delta) {
  state.customRoles[key] = Math.max(key === 'hackers' ? 1 : 0, state.customRoles[key] + delta);
  const playerCount = Object.keys((state.room && state.room.players) || {}).length;
  renderRoleControls(Math.max(MIN_PLAYERS, playerCount));
}

export function initHostSetup({ onReady }) {
  $('btnCreateRoom').onclick = () => {
    $('inputHostCode').value = state.roomCode;
    renderRoleControls(MIN_PLAYERS);
    showScreen('screenHostSetup');
  };

  $('btnRandCode').onclick = () => {
    state.roomCode = randomRoomCode();
    $('inputHostCode').value = state.roomCode;
  };

  $('btnImpMinus').onclick = () => adjustRole('hackers', -1);
  $('btnImpPlus').onclick = () => adjustRole('hackers', 1);
  $('btnDocMinus').onclick = () => adjustRole('antivirus', -1);
  $('btnDocPlus').onclick = () => adjustRole('antivirus', 1);
  $('btnAnaMinus').onclick = () => adjustRole('analyst', -1);
  $('btnAnaPlus').onclick = () => adjustRole('analyst', 1);

  $('btnCreateRoomSubmit').onclick = () => {
    const code = readRoomCode('inputHostCode');
    if (!code) return showToast('4 haneli oda kodu gir!');
    state.roomCode = code;
    state.myName = ($('inputHostName').value || 'Kurucu').trim();
    state.roleMode = 'host';
    onReady();
  };
}
