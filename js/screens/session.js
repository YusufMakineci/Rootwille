// Odaya giriş, geri dönüş ve çıkış.
import { state, uid } from '../state.js';
import { createRoom, closeRoom, cleanOldRooms, isHost, roomOwner, IN_MATCH } from '../game/host.js';
import { playersArray } from '../game/rules.js';
import { isCryptoReady, myPublicKey } from '../services/crypto.js';
import { readNode, patchNode } from '../services/roomStore.js';
import { getRoom, enterRoom, leaveRoom } from '../services/roomSync.js';
import { keepScreenOn } from '../services/wakeLock.js';
import { savePhoto, deletePhoto, forgetPhotos } from '../services/photos.js';
import { $, showToast, showSendError, toggleHidden } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';

const SESSION_KEY = 'rootville_session';

// main.js bağlar: ekranların kendi zamanlayıcılarını durdurması için
let onLeave = () => {};

const readSession = () => {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (_e) { return null; }
};

// room: daha önce çıkış yapıp dönen oyuncu için odanın son hali
function openRoom(room) {
  if (room && room.players && room.players[uid] && room.players[uid].away) {
    patchNode(state.roomCode, { [`players/${uid}/away`]: null }).catch(showSendError);
  }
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
  forgetPhotos();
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

const isActive = (room) => Boolean(room.players && room.players[uid] && !room.players[uid].left);

async function registerPlayer() {
  const player = { name: state.myName, pub: await myPublicKey(), photoV: await savePhoto(uid, state.myPhoto), alive: true, status: 'ONLINE' };
  await patchNode(state.roomCode, { [`players/${uid}`]: player });
}

// Fotoğraf adımından önce kodu denetler. Kod uygunsa true döner.
export async function checkHostCode(code) {
  try {
    const owner = await roomOwner(code);
    if (!owner) return true;
    if (owner === 'other') showToast('Bu kod kullanımda, başka bir kod seç.');
    else if (window.confirm('Bu kodla açık bir odan var. Odaya geri dönmek ister misin?')) {
      state.roomCode = code;
      state.roleMode = 'host';
      openRoom();
    }
  } catch (_e) {
    showSendError();
  }
  return false;
}

export async function hostRoom() {
  try {
    if (!await createRoom(state.roomCode)) {
      showScreen('screenHostSetup');
      return showToast('Bu kod kullanımda, başka bir kod seç.');
    }
    if (state.hostPlays) await registerPlayer(); // yalnızca yöneten kurucunun oyuncu kaydı olmaz
    openRoom();
  } catch (_e) {
    showSendError();
  }
}

// Odaya katılmaya engel olan durum; yoksa boş metin.
function joinProblem(room) {
  if (!room || !room.state) return 'Bu kodla açık bir oda yok.';
  if (room.state.phase !== 'lobby') return isActive(room) ? '' : 'Maç sürüyor. Yeni oyun açılınca katılabilirsin.';
  const taken = playersArray(room).some(p => p.id !== uid && p.name.toLocaleLowerCase('tr') === state.myName.toLocaleLowerCase('tr'));
  return taken ? 'Bu isim alınmış, başka bir isim yaz.' : '';
}

// Kod ve isim, fotoğraf çekilmeden önce de burada denetlenir.
export async function checkJoin(onReady) {
  try {
    const room = await readNode(state.roomCode);
    const problem = joinProblem(room);
    if (problem) return showToast(problem);
    if (room.hostId === uid) state.roleMode = 'host';
    if (room.state.phase === 'lobby') onReady();
    else openRoom(room);
  } catch (_e) {
    showSendError();
  }
}

export async function joinRoom() {
  try {
    const problem = joinProblem(await readNode(state.roomCode));
    if (problem) {
      showScreen('screenJoin');
      return showToast(problem);
    }
    await registerPlayer();
    openRoom();
  } catch (_e) {
    showSendError();
  }
}

export const sessionCode = () => (readSession() || {}).code;

export async function resume() {
  const session = readSession();
  if (!session) return;
  try {
    const room = await readNode(session.code);
    if (!room || (room.hostId !== uid && !isActive(room))) return forgetSession('Oda artık açık değil.');
    state.roomCode = session.code;
    state.roleMode = session.mode;
    openRoom(room);
  } catch (_e) {
    showSendError();
  }
}

// Lobiden çıkan oyuncu odadan silinir, yeniden katılabilir. Maç sırasında ya da sonunda çıkan oyuncunun yeri ve rolü durur:
// "Odaya geri dön" ile döner, o zamana kadar kurucunun ekranında "çıkış yaptı" görünür.
// Elenen oyuncuya maç bitene kadar çıkış düğmesi gösterilmez (ui/router.js).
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
  if (IN_MATCH.includes(phase) && !window.confirm('Oyun sürüyor. Dönene kadar hamle yapamaz ve oy veremezsin. Ana ekrandaki "Odaya geri dön" ile dönebilirsin. Çıkılsın mı?')) return;
  const code = state.roomCode;
  if (phase === 'lobby') forgetSession();
  else goHome();
  try {
    if (phase === 'lobby') await Promise.all([patchNode(code, { [`players/${uid}`]: null }), deletePhoto(code, uid)]);
    else await patchNode(code, { [`players/${uid}/away`]: true });
  } catch (_e) {
    showSendError();
  }
}

export function initSession({ onLeave: callback }) {
  onLeave = callback;
  $('btnResume').onclick = resume;
  renderResume();
  cleanOldRooms().catch(() => {});
  // Kurucunun sekmesi yanlışlıkla kapanırsa oyun durur
  window.addEventListener('beforeunload', (e) => {
    if (isHost() && state.roleMode === 'host') e.preventDefault();
  });
}
