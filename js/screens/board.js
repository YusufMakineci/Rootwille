import { state, randomRoomCode } from '../state.js';
import { startPolling, onBroadcast } from '../services/sync.js';
import { $, showToast, avatarHtml } from '../ui/dom.js';
import { showScreen, updateRoomPill } from '../ui/router.js';
import { renderWinStage } from '../ui/winStage.js';
import { playEjectionAnimation } from '../ui/ejection.js';

function playerCardHtml(p, showVotes) {
  return `
    <div class="p-card ${p.alive ? '' : 'dead'}">
      <div style="display:flex; align-items:center; gap:10px;">
        ${avatarHtml(p.photo)}
        <span class="p-name">${p.name}</span>
      </div>
      <span class="crew-badge ${p.alive ? 'b-alive' : 'b-dead'}">${p.alive ? 'ONLINE' : p.status}</span>
      ${showVotes ? `<span class="crew-badge" style="background:#f5c518; color:#1f1400;">🗳️ ${p.votes || 0} OY</span>` : ''}
      ${p.role ? `<span class="crew-badge b-role">${p.role}</span>` : ''}
    </div>
  `;
}

function renderBoardSummary(data) {
  if (!data) return;
  $('boardWaiting').classList.add('hidden');
  $('boardSummary').classList.remove('hidden');
  $('boardBanner').className = data.good ? 'banner good' : 'banner';
  $('boardDayTag').textContent = data.phaseLabel || (data.winner ? 'OYUN BİTTİ' : `GÜN ${data.day} BİTTİ`);
  $('boardHeadline').textContent = data.headline;
  $('boardDetail').textContent = data.detail || '';
  $('boardAliveCount').textContent = data.aliveCount;
  $('boardDeadCount').textContent = data.deadCount;
  renderWinStage('boardWinStage', data.winner, data.players);
  $('boardPlayersGrid').innerHTML = (data.players || []).map(p => playerCardHtml(p, data.showVotes)).join('');
  playEjectionAnimation(data.ejected);
}

// Bekleme ekranına döner ve geçerli oda kodunu dinlemeye başlar.
function listenToRoom() {
  $('boardCodeText').textContent = state.roomCode;
  updateRoomPill();
  $('boardWaiting').classList.remove('hidden');
  $('boardSummary').classList.add('hidden');
  startPolling(renderBoardSummary);
}

export function initBoard() {
  onBroadcast(renderBoardSummary);

  $('btnModeBoard').onclick = () => {
    $('inputBoardCode').value = state.roomCode;
    showScreen('screenBoard');
    listenToRoom();
  };

  $('btnBoardConnect').onclick = () => {
    const code = ($('inputBoardCode').value || '').replace(/\D/g, '').slice(0, 4);
    if (code.length !== 4) return showToast('Lütfen 4 haneli kod gir!');
    state.roomCode = code;
    showToast('Oda ' + state.roomCode + ' bağlandı!');
    listenToRoom();
  };

  $('btnBoardChangeCode').onclick = () => {
    state.roomCode = randomRoomCode();
    $('inputBoardCode').value = state.roomCode;
    listenToRoom();
  };
}
