import { state, uid } from '../state.js';
import { stopCamera } from '../services/camera.js';
import { audio, loadSound, startMenuMusic, stopMenuMusic } from '../services/audio.js';
import { hasFirebase } from '../services/roomStore.js';
import { getRoom } from '../services/roomSync.js';
import { $, toggleHidden } from './dom.js';

const MENU_SCREENS = ['screenHome', 'screenHostSetup', 'screenJoin', 'screenLobby'];
const SCREENS = [...MENU_SCREENS, 'screenPhoto', 'screenNight', 'screenDay', 'screenDayEnd', 'screenBoard'];

// Veritabanı adresi yalnızca kurucuya gösterilir. Başka bir cihazda gerekirse adresin sonuna ?ayar eklenir.
const SHOW_SETTINGS = new URLSearchParams(location.search).has('ayar');

export const isInMenu = () => MENU_SCREENS.some(id => !$(id).classList.contains('hidden'));

export function showScreen(id) {
  if (id !== 'screenPhoto') stopCamera();
  SCREENS.forEach(s => toggleHidden(s, s !== id));
  toggleHidden('btnHome', id === 'screenHome');
  toggleHidden('btnOpenSettings', id !== 'screenHostSetup' && !SHOW_SETTINGS);
  updateTopbar();
  if (isInMenu() && !audio.muted) startMenuMusic();
  else stopMenuMusic();
}

export function updateTopbar() {
  loadSound(state.roleMode === 'board');
  $('btnToggleAudio').textContent = audio.muted ? '🔇 SES KAPALI' : '🔊 SES AÇIK';
  $('btnToggleAudio').classList.toggle('red', audio.muted);

  toggleHidden('topRoomPill', state.roleMode === null);
  $('topRoomPill').textContent = 'ODA ' + state.roomCode;

  const online = hasFirebase();
  $('topSyncPill').textContent = online ? 'ONLINE FIREBASE' : 'YEREL SEKME MODU';
  $('topSyncPill').className = online ? 'pill ok' : 'pill warn';

  const room = getRoom();
  const me = room && room.players && room.players[uid];
  // Elenen oyuncu sonraki maçta da lazım: maç bitene kadar çıkış düğmesi görünmez
  const inMatch = Boolean(room) && !['lobby', 'ended'].includes(room.state.phase);
  toggleHidden('btnHome', !$('screenHome').classList.contains('hidden') || (state.roleMode === 'player' && Boolean(me) && !me.alive && inMatch));

  const showMe = Boolean(me) && state.roleMode !== 'board';
  toggleHidden('topMePill', !showMe);
  if (showMe) $('topMePill').textContent = (me.alive ? '🟢 ' : '💀 ') + me.name;
}
