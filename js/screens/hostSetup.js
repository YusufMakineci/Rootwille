import { MAX_NAME } from '../config.js';
import { state, randomRoomCode } from '../state.js';
import { $, showToast, readRoomCode, toggleHidden } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';
import { checkHostCode, checkSecure } from './session.js';

function renderHostPlays() {
  $('btnHostPlays').textContent = state.hostPlays ? 'BEN DE OYNUYORUM' : 'SADECE YÖNETİYORUM';
  toggleHidden('inputHostName', !state.hostPlays);
}

export function initHostSetup({ onReady }) {
  $('btnCreateRoom').onclick = () => {
    $('inputHostCode').value = state.roomCode;
    renderHostPlays();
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

  $('btnCreateRoomSubmit').onclick = async () => {
    const code = readRoomCode('inputHostCode');
    if (!code) return showToast('4 haneli oda kodu gir!');
    if (!checkSecure()) return;
    $('btnCreateRoomSubmit').disabled = true;
    const free = await checkHostCode(code);
    $('btnCreateRoomSubmit').disabled = false;
    if (!free) return;
    state.roomCode = code;
    state.myName = $('inputHostName').value.trim().slice(0, MAX_NAME) || 'Kurucu';
    state.roleMode = 'host';
    onReady();
  };
}
