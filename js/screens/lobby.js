import { ROLES } from '../config.js';
import { state, uid } from '../state.js';
import { isHost, startMatch, startProblem, kickPlayer, resetScores } from '../game/host.js';
import { getRoleDist, playersArray } from '../game/rules.js';
import { getRoom } from '../services/roomSync.js';
import { $, escapeHtml, setHtml, showSendError, playerCardHtml, toggleHidden } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';
import { openMatchRoles } from './info.js';
import { renderLobbySettings, initLobbySettings } from './lobbySettings.js';

// Bundan kalabalıkta tek kişilik roller yetmez
const BIG_ROOM = 16;

export function renderLobby(room, { list }) {
  const host = isHost(room);
  $('lobbyCode').textContent = state.roomCode;
  $('lobbyCountPill').textContent = `${list.length} OYUNCU`;
  setHtml($('lobbyPlayers'), list.map(p => playerCardHtml(p, `
    <div class="btn-row">
      <span class="crew-badge ${p.away ? 'b-dead' : 'b-alive'}">${p.away ? 'ÇIKTI' : p.id === room.hostId ? 'KURUCU' : 'HAZIR'}</span>
      ${room.scores && room.scores[p.id] ? `<span class="crew-badge b-role">${Number(room.scores[p.id].total)} PUAN</span>` : ''}
      ${host && p.id !== uid ? `<button class="btn-chip red" data-kick="${escapeHtml(p.id)}" data-name="${escapeHtml(p.name)}">ÇIKAR</button>` : ''}
    </div>
  `)).join(''));

  const problem = startProblem(room);
  const dist = getRoleDist(Math.max(list.length, 1), room.roleConfig);
  const summary = Object.entries(dist).filter(([, count]) => count > 0).map(([role, count]) => `${count} ${ROLES[role].short}`).join(' • ');
  $('lobbyRoleSummary').textContent = problem || summary + (host && list.length > BIG_ROOM ? '. Bu kalabalıkta iki ayrı oda daha dengeli olur.' : '');
  toggleHidden('btnMatchRoles', Boolean(problem));
  renderLobbySettings(room, host);
  toggleHidden('btnHostStartMatch', !host);
  $('btnHostStartMatch').disabled = Boolean(problem);
  toggleHidden('btnResetScores', !host || !room.scores);
  toggleHidden('lobbyWaitText', host);
  showScreen('screenLobby');
}

export function initLobby() {
  initLobbySettings();
  $('btnMatchRoles').onclick = () => {
    const room = getRoom();
    if (room) openMatchRoles(getRoleDist(playersArray(room).length, room.roleConfig));
  };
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
