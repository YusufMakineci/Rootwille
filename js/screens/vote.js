import { state, findPlayer, alivePlayers } from '../state.js';
import { resolveVotes } from '../game/rules.js';
import { publishToBoard } from '../game/summary.js';
import { $, renderTargets } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';
import { openLock } from './lock.js';

let onVoteOver = () => {};

export function startVote() {
  state.voteQueue = alivePlayers().map(p => p.id);
  state.voteIdx = 0;
  state.voteTallies = {};
  state.passVotes = 0;
  publishToBoard({
    phaseLabel: `GİZLİ OYLAMA • GÜN ${state.round}`,
    headline: '🗳️ GİZLİ OYLAMA BAŞLADI',
    detail: 'Herkes sırayla telefonunu alıp gizlice oyunu kullanıyor...'
  });
  openTurn();
}

function openTurn() {
  const voter = findPlayer(state.voteQueue[state.voteIdx]);
  if (!voter) return onVoteOver(resolveVotes(state.voteTallies, state.passVotes));
  openLock(voter, `GİZLİ OYLAMA • GÜN ${state.round}`, () => openBallot(voter));
}

function openBallot(voter) {
  state.voteTarget = null;
  $('btnConfirmVote').disabled = true;
  $('voteProgressPill').textContent = `OY ${state.voteIdx + 1} / ${state.voteQueue.length}`;
  $('votePlayerName').textContent = `${voter.name}, sıra sizde!`;
  const targets = alivePlayers().filter(p => p.id !== voter.id);
  renderTargets($('voteTargets'), targets, 'danger-sel', (p) => {
    state.voteTarget = p.id;
    $('btnConfirmVote').disabled = false;
  });
  showScreen('screenVoteTurn');
}

// targetId === null -> pas oyu
function castVote(targetId) {
  if (targetId === null) state.passVotes += 1;
  else state.voteTallies[targetId] = (state.voteTallies[targetId] || 0) + 1;
  state.voteIdx += 1;
  openTurn();
}

export function initVote({ onDone }) {
  onVoteOver = onDone;
  $('btnPassVote').onclick = () => castVote(null);
  $('btnConfirmVote').onclick = () => castVote(state.voteTarget);
}
