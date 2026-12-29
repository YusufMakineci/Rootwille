import { MIN_PLAYERS } from '../config.js';
import { state, uid, resetSelections } from '../state.js';
import { createRoom, addPlayer, beginMatch } from '../game/room.js';
import { getRoleDist } from '../game/rules.js';
import { stopCamera } from '../services/camera.js';
import { dbGet, dbPut } from '../services/roomStore.js';
import { applyRoom, startPolling } from '../services/roomSync.js';
import { $, showToast, playerCardHtml } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';

// Kurucu odayı sıfırdan açar; oyuncu var olan odaya eklenir (oda yoksa kurucusu olur).
export async function enterLobby() {
  stopCamera();
  let room = await dbGet(state.roomCode);
  if (state.roleMode === 'host') room = createRoom(state.roomCode, uid, state.customRoles, 'Kodla odaya katıl.');
  else if (!room) room = createRoom(state.roomCode, uid, state.customRoles, '');
  addPlayer(room, uid, state.myName, state.myPhoto);
  await dbPut(state.roomCode, room);
  applyRoom(room);
  startPolling();
}

export function renderLobby(room, { list }) {
  const isHost = room.hostId === uid;
  $('lobbyCode').textContent = state.roomCode;
  $('lobbyCountPill').textContent = `${list.length} OYUNCU`;
  // Lobide herkes hayatta sayılır
  $('lobbyPlayers').innerHTML = list.map(p => playerCardHtml(
    { ...p, alive: true },
    `<span class="crew-badge b-alive">${p.id === room.hostId ? 'KURUCU' : 'HAZIR'}</span>`
  )).join('');
  const d = getRoleDist(list.length, room.roleConfig || state.customRoles);
  $('lobbyRoleSummary').textContent = `${d.hackers} Impostor • ${d.antivirus} Doktor • ${d.analyst} Analist • ${d.engineers} Crewmate`;
  $('btnHostStartMatch').classList.toggle('hidden', !isHost);
  $('btnHostStartMatch').disabled = list.length < MIN_PLAYERS;
  $('lobbyWaitText').classList.toggle('hidden', isHost);
  showScreen('screenLobby');
}

async function startMatch() {
  const room = await dbGet(state.roomCode);
  if (!room || room.hostId !== uid) return;
  if (Object.keys(room.players || {}).length < MIN_PLAYERS) return showToast(`En az ${MIN_PLAYERS} oyuncu lazım!`);
  beginMatch(room, state.customRoles);
  resetSelections();
  state.lastWinSoundKey = '';
  await dbPut(state.roomCode, room);
  applyRoom(room);
}

export function initLobby() {
  $('btnHostStartMatch').onclick = startMatch;
}
