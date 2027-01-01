import { MAX_NAME } from '../config.js';
import { state } from '../state.js';
import { $, showToast, readRoomCode } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';
import { checkJoin, checkSecure } from './session.js';

// Karekodla gelenlerde kod dolu gelir.
export function openJoin(code = '') {
  $('inputJoinCode').value = code;
  showScreen('screenJoin');
}

export function initJoin({ onReady }) {
  $('btnJoinRoom').onclick = () => openJoin();

  $('btnJoinSubmit').onclick = async () => {
    const code = readRoomCode('inputJoinCode');
    const name = $('inputJoinName').value.trim().slice(0, MAX_NAME);
    if (!code) return showToast('4 haneli oda kodu gir!');
    if (!name) return showToast('Adını yaz!');
    if (!checkSecure()) return;
    state.roomCode = code;
    state.myName = name;
    state.roleMode = 'player';
    $('btnJoinSubmit').disabled = true;
    await checkJoin(onReady);
    $('btnJoinSubmit').disabled = false;
  };
}
