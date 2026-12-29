import { state } from '../state.js';
import { $, showToast, readRoomCode } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';

export function initJoin({ onReady }) {
  $('btnJoinRoom').onclick = () => {
    $('inputJoinCode').value = state.roomCode;
    showScreen('screenJoin');
  };

  $('btnJoinSubmit').onclick = () => {
    const code = readRoomCode('inputJoinCode');
    const name = ($('inputJoinName').value || '').trim();
    if (!code) return showToast('4 haneli oda kodu gir!');
    if (!name) return showToast('Adını yaz!');
    state.roomCode = code;
    state.myName = name;
    state.roleMode = 'player';
    onReady();
  };
}
