// Sabah raporu ve gizli oylama.
import { state, uid } from '../state.js';
import { currentRound, dayVotes } from '../game/rules.js';
import { tryResolveVotes } from '../game/resolve.js';
import { dbGet, dbPatch } from '../services/roomStore.js';
import { applyRoom, refreshRoom } from '../services/roomSync.js';
import { $, showToast, renderTargets } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';

export function renderDay(room, { st, round, list }) {
  const me = room.players && room.players[uid];
  const isHost = room.hostId === uid;
  const good = st.morningGood !== false;
  $('morningBanner').className = good ? 'banner good' : 'banner';
  $('morningTitle').textContent = good ? 'KİMSE ÖLMEDİ!' : 'SABOTAGE!';
  $('morningSub').textContent = st.morningText || '';

  const votes = dayVotes(room, round);
  const alive = list.filter(p => p.alive);
  const alreadyVoted = votes[uid] !== undefined;
  const canVote = Boolean(me && me.alive && !alreadyVoted);

  const targets = canVote ? alive.filter(p => p.id !== uid) : [];
  renderTargets($('voteTargets'), targets, state.selectedVote, 'danger-sel', (id) => {
    state.selectedVote = id;
    applyRoom(room);
  });
  $('btnPassVote').disabled = !canVote;
  $('btnConfirmVote').disabled = !canVote || !state.selectedVote;

  const votedCount = alive.filter(p => votes[p.id] !== undefined).length;
  $('voteStatusText').textContent = alreadyVoted ? '✓ Oyun gizlice kaydedildi.' : `Oylar: ${votedCount} / ${alive.length}`;
  $('btnHostForceResolveVote').classList.toggle('hidden', !isHost);
  showScreen('screenDay');
  if (isHost) tryResolveVotes(room);
}

async function submitVote(targetId) {
  const round = currentRound(await dbGet(state.roomCode));
  await dbPatch(state.roomCode, `votes/${round}/${uid}`, { targetId, at: Date.now() });
  state.selectedVote = null;
  await refreshRoom();
}

async function forceResolve() {
  await dbPatch(state.roomCode, 'state/forceResolveVote', true);
  await tryResolveVotes(await dbGet(state.roomCode));
}

export function initDay() {
  $('btnPassVote').onclick = () => submitVote('PASS');
  $('btnConfirmVote').onclick = () => {
    if (!state.selectedVote) return showToast('Önce birini seç!');
    submitVote(state.selectedVote);
  };
  $('btnHostForceResolveVote').onclick = forceResolve;
}
