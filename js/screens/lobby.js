import { MIN_PLAYERS, ROLES } from '../config.js';
import { state, uid } from '../state.js';
import { isHost, startMatch, kickPlayer, resetScores } from '../game/host.js';
import { getRoleDist } from '../game/rules.js';
import { $, escapeHtml, setHtml, showSendError, houseHtml, toggleHidden } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';

export function renderLobby(room, { list }) {
  const host = isHost(room);
  $('lobbyCode').textContent = state.roomCode;
  $('lobbyCountPill').textContent = `${list.length} oyuncu`;
  setHtml($('lobbyPlayers'), list.map(p => houseHtml(p, `
    ${p.id === room.hostId ? '<small>Kurucu</small>' : ''}
    ${room.scores && room.scores[p.id] ? `<small>${Number(room.scores[p.id].total)} puan</small>` : ''}
    ${host && p.id !== uid ? `<button class="btn-text" data-kick="${escapeHtml(p.id)}" data-name="${escapeHtml(p.name)}">Çıkar</button>` : ''}
  `)).join(''));

  const enough = list.length >= MIN_PLAYERS;
  const dist = getRoleDist(Math.max(list.length, 1), room.roleConfig);
  $('lobbyRoleSummary').textContent = enough
    ? Object.entries(dist).filter(([, count]) => count > 0).map(([role, count]) => `${count} ${ROLES[role].short}`).join(', ')
    : `Başlamak için en az ${MIN_PLAYERS} oyuncu gerekiyor.`;
  toggleHidden('btnHostStartMatch', !host);
  $('btnHostStartMatch').disabled = !enough;
  toggleHidden('btnResetScores', !host || !room.scores);
  toggleHidden('lobbyWaitText', host);
  showScreen('screenLobby');
}

export function initLobby() {
  $('btnHostStartMatch').onclick = async () => {
    if (!await startMatch()) showSendError();
  };
  $('btnResetScores').onclick = async () => {
    if (window.confirm('Genel puan tablosu sıfırlansın mı?') && !await resetScores()) showSendError();
  };
  $('lobbyPlayers').onclick = async (e) => {
    const { kick, name } = e.target.dataset;
    if (!kick || !window.confirm(`${name} odadan çıkarılsın mı?`)) return;
    if (!await kickPlayer(kick)) showSendError();
  };
}
