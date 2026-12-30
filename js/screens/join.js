import { MAX_NAME } from '../config.js';
import { state } from '../state.js';
import { $, showToast, readRoomCode } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';
import { checkSecure } from './session.js';

export function initJoin({ onReady }) {
  $('btnJoinRoom').onclick = () => {
    $('inputJoinCode').value = '';
    showScreen('screenJoin');
  };

  $('btnJoinSubmit').onclick = () => {
    const code = readRoomCode('inputJoinCode');
    const name = $('inputJoinName').value.trim().slice(0, MAX_NAME);
    if (!code) return showToast('4 haneli oda kodu gir!');
    if (!name) return showToast('Adını yaz!');
    if (!checkSecure()) return;
    state.roomCode = code;
    state.myName = name;
    state.roleMode = 'player';
    onReady();
  };
}
