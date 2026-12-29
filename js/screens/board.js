// Tahta / TV ekranı: odayı yalnızca izler.
import { ROLES } from '../config.js';
import { state, randomRoomCode } from '../state.js';
import { startPolling } from '../services/roomSync.js';
import { $, showToast, readRoomCode, playerCardHtml } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';
import { renderWinStage } from '../ui/winStage.js';

function badgesHtml(p, sum, winner) {
  const votes = (sum.tallies && sum.tallies[p.id]) || 0;
  return `
    <span class="crew-badge ${p.alive ? 'b-alive' : 'b-dead'}">${p.alive ? 'ONLINE' : (p.status || 'ELENDİ')}</span>
    ${sum.showVotes ? `<span class="crew-badge" style="background:#f5c518;color:#1f1400;">🗳️ ${votes} OY</span>` : ''}
    ${(!p.alive || winner) && p.role ? `<span class="crew-badge b-role">${ROLES[p.role].label}</span>` : ''}
  `;
}

export function renderBoard(_room, { st, round, list }) {
  const sum = st.summary || {};
  const aliveCount = list.filter(p => p.alive).length;
  $('boardWaiting').classList.add('hidden');
  $('boardSummary').classList.remove('hidden');
  $('boardAliveCount').textContent = aliveCount;
  $('boardDeadCount').textContent = list.length - aliveCount;
  $('boardBanner').className = sum.good === false ? 'banner' : 'banner good';
  $('boardDayTag').textContent = sum.phaseLabel || `TUR ${round}`;
  $('boardHeadline').textContent = sum.headline || 'LOBİ';
  $('boardDetail').textContent = sum.detail || `${list.length} oyuncu bağlı.`;
  renderWinStage('boardWinStage', st.winner, list);
  $('boardPlayersGrid').innerHTML = list.map(p => playerCardHtml(p, badgesHtml(p, sum, st.winner))).join('');
}

function showWaiting() {
  $('inputBoardCode').value = state.roomCode;
  $('boardCodeText').textContent = state.roomCode;
  $('boardWaiting').classList.remove('hidden');
  $('boardSummary').classList.add('hidden');
}

export function initBoard() {
  $('btnModeBoard').onclick = () => {
    state.roleMode = 'board';
    showWaiting();
    showScreen('screenBoard');
    startPolling();
  };

  $('btnBoardConnect').onclick = () => {
    const code = readRoomCode('inputBoardCode');
    if (!code) return showToast('4 haneli kod gir!');
    state.roomCode = code;
    $('boardCodeText').textContent = code;
    startPolling();
  };

  $('btnBoardChangeCode').onclick = () => {
    state.roomCode = randomRoomCode();
    showWaiting();
    startPolling();
  };
}
