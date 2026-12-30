// Odaya giriş, geri dönüş ve çıkış.
import { state, uid } from '../state.js';
import { createRoom, closeRoom, isHost } from '../game/host.js';
import { playersArray } from '../game/rules.js';
import { isCryptoReady, myPublicKey } from '../services/crypto.js';
import { readNode, patchNode } from '../services/roomStore.js';
import { getRoom, enterRoom, leaveRoom } from '../services/roomSync.js';
import { keepScreenOn } from '../services/wakeLock.js';
import { savePhoto } from '../services/photos.js';
import { $, showToast, showSendError, toggleHidden } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';

const SESSION_KEY = 'rootville_session';

// main.js bağlar: ekranların kendi zamanlayıcılarını durdurması için
let onLeave = () => {};

const readSession = () => {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (_e) { return null; }
};

function openRoom() {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ code: state.roomCode, mode: state.roleMode }));
  enterRoom();
  keepScreenOn();
}

export function goHome(message) {
  leaveRoom();
  onLeave();
  state.roleMode = null;
  showScreen('screenHome');
  renderResume();
  if (message) showToast(message);
}

export function forgetSession(message) {
  localStorage.removeItem(SESSION_KEY);
  goHome(message);
}

function renderResume() {
  const session = readSession();
  toggleHidden('btnResume', !session);
  if (session) $('resumeCode').textContent = session.code;
}

export function checkSecure() {
  if (isCryptoReady()) return true;
  showToast('Gizli roller için siteyi HTTPS üzerinden aç.');
  return false;
}

// Kurucu oynamıyorsa fotoğraf adımı atlanır ve oyuncu kaydı oluşmaz.
async function registerPlayer(room) {
  const taken = playersArray(room).some(p => p.id !== uid && p.name.toLocaleLowerCase('tr') === state.myName.toLocaleLowerCase('tr'));
  if (taken) {
    showToast('Bu isim alınmış, başka bir isim yaz.');
    return false;
  }
  const player = { name: state.myName, pub: await myPublicKey(), photoV: await savePhoto(uid, state.myPhoto), alive: true, status: 'ONLINE' };
  await patchNode(state.roomCode, { [`players/${uid}`]: player });
  return true;
}

export async function hostRoom() {
  try {
    if (!await createRoom(state.roomCode)) {
      showScreen('screenHostSetup');
      return showToast('Bu kod kullanımda, başka bir kod seç.');
    }
    if (state.hostPlays) await registerPlayer(null);
    openRoom();
  } catch (_e) {
    showSendError();
  }
}

export async function joinRoom() {
  try {
    const room = await readNode(state.roomCode);
    if (!room || !room.state) {
      showScreen('screenJoin');
      return showToast('Bu kodla açık bir oda yok.');
    }
    const known = room.players && room.players[uid];
    if (room.state.phase === 'lobby') {
      if (!await registerPlayer(room)) return showScreen('screenJoin');
    } else if (!known) {
      return goHome('Oyun başladı, bu maça katılamazsın.');
    }
    if (room.hostId === uid) state.roleMode = 'host';
    openRoom();
  } catch (_e) {
    showSendError();
  }
}

async function resume() {
  const session = readSession();
  if (!session) return;
  try {
    const room = await readNode(session.code);
    if (!room || (room.hostId !== uid && !(room.players && room.players[uid]))) return forgetSession('Oda artık açık değil.');
    state.roomCode = session.code;
    state.roleMode = session.mode;
    openRoom();
  } catch (_e) {
    showSendError();
  }
}

// Lobiden çıkan oyuncu odadan silinir. Maç sırasında çıkan, ana ekrandan geri dönebilir.
export async function leave() {
  const room = getRoom();
  if (!room || state.roleMode === 'board') return goHome();
  const { phase } = room.state;
  if (isHost(room)) {
    if (!window.confirm('Çıkarsan oda herkes için kapanır; puan tablosu ve fotoğraflar silinir. Emin misin?')) return;
    const code = state.roomCode;
    forgetSession();
    try { await closeRoom(code); } catch (_e) { showSendError(); }
    return;
  }
  if (phase === 'lobby') {
    const code = state.roomCode;
    forgetSession();
    return patchNode(code, { [`players/${uid}`]: null }).catch(showSendError);
  }
  if (phase !== 'ended' && !window.confirm('Oyun sürüyor. Çıkarsan herkes seni bekler. Emin misin?')) return;
  goHome();
}

export function initSession({ onLeave: callback }) {
  onLeave = callback;
  $('btnResume').onclick = resume;
  renderResume();
}
