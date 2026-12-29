// Gün sonu ve oyun sonu ekranı.
import { state, uid, resetSelections } from '../state.js';
import { beginNight, returnToLobby } from '../game/room.js';
import { currentRound } from '../game/rules.js';
import { dbGet, dbPut } from '../services/roomStore.js';
import { applyRoom } from '../services/roomSync.js';
import { $ } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';
import { renderWinStage } from '../ui/winStage.js';

export function renderDayEnd(room, { st, round, list }) {
  const isHost = room.hostId === uid;
  const sum = st.summary || {};
  $('dayEndBanner').className = sum.good === false ? 'banner' : 'banner good';
  $('dayEndTag').textContent = st.winner ? 'OYUN BİTTİ' : `GÜN ${round} BİTTİ`;
  $('dayEndTitle').textContent = sum.headline || 'Sonuç';
  $('dayEndSub').textContent = sum.detail || '';
  renderWinStage('phoneWinStage', st.winner, list);
  $('btnHostNextNight').classList.toggle('hidden', !isHost || Boolean(st.winner));
  $('btnHostNewMatch').classList.toggle('hidden', !isHost || !st.winner);
  $('endWaitText').classList.toggle('hidden', isHost);
  showScreen('screenDayEnd');
}

async function nextNight() {
  const room = await dbGet(state.roomCode);
  if (!room || room.hostId !== uid) return;
  beginNight(room, currentRound(room) + 1);
  resetSelections();
  await dbPut(state.roomCode, room);
  applyRoom(room);
}

async function newMatch() {
  const room = await dbGet(state.roomCode);
  if (!room || room.hostId !== uid) return;
  returnToLobby(room);
  resetSelections();
  state.lastEjectKey = '';
  state.lastWinSoundKey = '';
  await dbPut(state.roomCode, room);
  applyRoom(room);
}

export function initDayEnd() {
  $('btnHostNextNight').onclick = nextNight;
  $('btnHostNewMatch').onclick = newMatch;
}
