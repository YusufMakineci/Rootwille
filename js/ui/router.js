import { state, uid } from '../state.js';
import { stopCamera } from '../services/camera.js';
import { audio, startMenuMusic, stopMenuMusic } from '../services/audio.js';
import { hasFirebase } from '../services/roomStore.js';
import { $ } from './dom.js';

const MENU_SCREENS = ['screenHome', 'screenHostSetup', 'screenJoin', 'screenLobby'];
const SCREENS = [...MENU_SCREENS, 'screenPhoto', 'screenNight', 'screenDay', 'screenDayEnd', 'screenBoard'];

export const isInMenu = () => MENU_SCREENS.some(id => !$(id).classList.contains('hidden'));

export function showScreen(id) {
  if (id !== 'screenPhoto') stopCamera();
  SCREENS.forEach(s => $(s).classList.toggle('hidden', s !== id));
  $('btnHome').classList.toggle('hidden', id === 'screenHome');
  if (isInMenu() && !audio.muted) startMenuMusic();
  else stopMenuMusic();
  updateTopbar();
}

export function updateTopbar() {
  $('topRoomPill').classList.toggle('hidden', !state.roomCode || state.roleMode === null);
  $('topRoomPill').textContent = 'ODA ' + state.roomCode;

  const online = hasFirebase();
  $('topSyncPill').textContent = online ? 'ONLINE FIREBASE' : 'YEREL SEKME MODU';
  $('topSyncPill').className = online ? 'pill ok' : 'pill warn';

  const me = state.room && state.room.players && state.room.players[uid];
  const showMe = Boolean(me) && state.roleMode !== 'board';
  $('topMePill').classList.toggle('hidden', !showMe);
  if (showMe) $('topMePill').textContent = (me.alive ? '🟢 ' : '💀 ') + me.name;
}
