import { state, uid } from '../state.js';
import { stopCamera } from '../services/camera.js';
import { audio, startMenuMusic, stopMenuMusic } from '../services/audio.js';
import { hasFirebase } from '../services/roomStore.js';
import { getRoom } from '../services/roomSync.js';
import { $, toggleHidden } from './dom.js';

const MENU_SCREENS = ['screenHome', 'screenHostSetup', 'screenJoin', 'screenLobby'];
// Sahne, sayfanın renklerini belirler (css/base.css). Oylama ve kazanan gibi alt sahneleri ekranlar kendisi verir.
const SCENES = { screenHome: 'home', screenHostSetup: 'form', screenJoin: 'form', screenPhoto: 'form', screenLobby: 'lobby', screenNight: 'night', screenDay: 'day', screenDayEnd: 'dusk', screenBoard: 'form' };
const SCREENS = [...MENU_SCREENS, 'screenPhoto', 'screenNight', 'screenDay', 'screenDayEnd', 'screenBoard'];

export const isInMenu = () => MENU_SCREENS.some(id => !$(id).classList.contains('hidden'));

export function setScene(scene) {
  if (document.body.dataset.scene === scene) return;
  document.body.dataset.scene = scene;
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.body).backgroundColor;
}

export function showScreen(id, scene = SCENES[id]) {
  setScene(scene);
  if (id !== 'screenPhoto') stopCamera();
  SCREENS.forEach(s => toggleHidden(s, s !== id));
  toggleHidden('btnHome', id === 'screenHome');
  if (isInMenu() && !audio.muted) startMenuMusic();
  else stopMenuMusic();
  updateTopbar();
}

export function updateTopbar() {
  toggleHidden('topRoomPill', state.roleMode === null);
  $('topRoomPill').textContent = 'Oda ' + state.roomCode;

  const online = hasFirebase();
  $('topSyncPill').textContent = online ? '' : 'Çevrimdışı deneme';

  const room = getRoom();
  const me = room && room.players && room.players[uid];
  const showMe = Boolean(me) && state.roleMode !== 'board';
  toggleHidden('topMePill', !showMe);
  if (showMe) $('topMePill').textContent = me.name + (me.alive ? '' : ' (elendi)');
}
