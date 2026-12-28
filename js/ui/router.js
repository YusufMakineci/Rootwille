import { state } from '../state.js';
import { stopCamera } from '../services/camera.js';
import { audio, startMenuMusic, stopMenuMusic } from '../services/audio.js';
import { isRemoteEnabled } from '../services/sync.js';
import { $ } from './dom.js';

const SCREENS = [
  'screenHome', 'screenSetup', 'screenPhoto', 'screenLock', 'screenAction',
  'screenDay', 'screenVoteTurn', 'screenDayEnd', 'screenBoard'
];

export const isInMenu = () =>
  !$('screenHome').classList.contains('hidden') || !$('screenSetup').classList.contains('hidden');

export function showScreen(id) {
  if (id !== 'screenPhoto') stopCamera();
  SCREENS.forEach(s => $(s).classList.toggle('hidden', s !== id));
  $('btnHome').classList.toggle('hidden', id === 'screenHome');
  $('topRoomPill').classList.toggle('hidden', id === 'screenHome');
  updateRoomPill();
  if (isInMenu() && !audio.muted) startMenuMusic();
  else stopMenuMusic();
  updateSyncBadge();
}

export function updateRoomPill() {
  $('topRoomPill').textContent = 'ODA ' + state.roomCode;
}

export function updateSyncBadge() {
  const pill = $('topSyncPill');
  const live = isRemoteEnabled();
  pill.textContent = live ? 'CANLI FIREBASE' : 'YEREL MOD';
  pill.className = live ? 'pill ok' : 'pill warn';
}
