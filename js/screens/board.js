// Tahta / TV ekranı: odayı yalnızca izler. Oyunun kart ve banner'larını televizyona göre büyük gösterir.
import { ROLES, WINNERS, WIN_REASONS, teamReveal } from '../config.js';
import qrcode from '../vendor/qrcode.js';
import { state } from '../state.js';
import { nightWaiting, skipWaiting, voteWaiting, submissions } from '../game/host.js';
import { votesNeeded } from '../game/rules.js';
import { standings } from '../game/score.js';
import { enterRoom } from '../services/roomSync.js';
import { $, avatarHtml, escapeHtml, setHtml, showToast, readRoomCode, toggleHidden } from '../ui/dom.js';
import { votesHtml } from '../ui/votes.js';
import { clockText, isUrgent, isHostLate } from '../ui/countdown.js';
import { showScreen, updateTopbar } from '../ui/router.js';
import { rememberScores } from './info.js';

const EJECT_MS = 4700; // effects.js'teki fırlatma animasyonu
const EVENT_MS = 3600;
const WIN_MS = 10000;
const INTRO_MS = 12000; // maç başındaki rol sayıları
const VOTES_MS = 20000;
const LAST_VOTES_MS = 9000; // oylamayla biten maçta
const ROLES_MS = 14000;
const REVEAL_MS = 4000; // sıralamanın sondan başa açılma süresi

const avatar = (player) => avatarHtml(player, 'tv-avatar');

const LAYERS = ['tvEvent', 'tvVotes', 'tvWin', 'tvRoles', 'tvScores'];
const EVENTS = {
  hack: { icon: '💀', tag: 'SABOTAGE!', text: 'sistemden düştü' },
  shot: { icon: '🎯', tag: 'GRİ ŞAPKA', text: 'vuruldu' },
  revive: { icon: '✨', tag: 'YEDEKLEME', good: true, text: 'oyuna geri döndü!' },
  saved: { icon: '🛡️', tag: 'ANTİVİRÜS', good: true, title: 'SALDIRI ENGELLENDİ', text: 'Kimse ölmedi' },
  quiet: { icon: '☀️', tag: 'SABAH RAPORU', good: true, title: 'SAKİN BİR GECE', text: 'Kimse ölmedi' }
};

// --- Sahne sırası: roller (maç başı) | olaylar -> oylar -> kazanan -> roller -> genel sıralama ---
let sceneKey = '';
let sceneTimer = null;

function showLayer(id) {
  LAYERS.forEach(layer => toggleHidden(layer, layer !== id));
}

function runScenes(scenes) {
  clearTimeout(sceneTimer);
  const [scene, ...rest] = scenes;
  if (!scene) return showLayer(null);
  scene.show();
  if (scene.ms) sceneTimer = setTimeout(() => runScenes(rest), scene.ms);
}

function eventScene({ type, id }, list) {
  const event = EVENTS[type];
  const player = list.find(p => p.id === id);
  if (!event || (!event.title && !player)) return [];
  return [{
    ms: EVENT_MS,
    show() {
      $('tvEvent').innerHTML = `
        <div class="tv-event ${type}">
          ${player ? avatar(player) : ''}
          <span class="tv-event-icon">${event.icon}</span>
        </div>
        <div class="banner ${event.good ? 'good' : ''}">
          <div class="mono">${event.tag}</div>
          <h2>${escapeHtml(player ? player.name : event.title)}</h2>
          <p>${event.text}${player && !event.good && typeof player.bad === 'boolean' ? `. ${teamReveal(player.bad)}` : ''}</p>
        </div>
      `;
      showLayer('tvEvent');
    }
  }];
}

const columnsOf = (count) => (count <= 4 ? Math.max(1, count) : count <= 8 ? 4 : count <= 15 ? 5 : 6);

function votesScene(ballots, list, ms) {
  return {
    ms,
    show() {
      const { html, count } = votesHtml(ballots, list);
      $('tvVotesBody').style.setProperty('--cols', columnsOf(count));
      $('tvVotesBody').style.setProperty('--face', count <= 4 ? '8vh' : count <= 8 ? '6.5vh' : '5vh');
      $('tvVotesBody').innerHTML = html;
      showLayer('tvVotes');
    }
  };
}

function showRoles(title, cards) {
  $('tvRolesTitle').textContent = title;
  $('tvRolesBody').style.setProperty('--cols', cards.length <= 4 ? Math.max(1, cards.length) : cards.length <= 9 ? 3 : 4);
  $('tvRolesBody').innerHTML = cards.join('');
  showLayer('tvRoles');
}

// Maç başı: hangi rolden kaç kişi var. Kimin hangi rolde olduğu görünmez.
const introScene = (matchRoles) => ({
  ms: INTRO_MS,
  show: () => showRoles('BU MAÇTA', Object.keys(ROLES).filter(key => matchRoles[key] > 0).map(key => `
    <div class="p-card tv-role"><strong>${Number(matchRoles[key])}</strong><div><b style="color:${ROLES[key].color}">${ROLES[key].short}</b></div></div>
  `))
});

// Maç sonu: kim hangi roldeydi, önce virüs takımı.
const rolesScene = (list) => ({
  ms: ROLES_MS,
  show: () => showRoles('KİM HANGİ ROLDEYDİ?', Object.keys(ROLES).flatMap(key => list.filter(p => p.role === key)).map(p => `
    <div class="p-card tv-role">${avatar(p)}<div><b>${escapeHtml(p.name)}</b><em style="color:${ROLES[p.role].color}">${ROLES[p.role].short}</em></div></div>
  `))
});

function winScene(st, list) {
  return {
    ms: WIN_MS,
    show() {
      const winners = list.filter(p => st.winners && st.winners[p.id]);
      $('tvWin').innerHTML = `
        <div class="banner ${st.winner === WINNERS.VILLAGE ? 'good' : ''}">
          <div class="mono">OYUN BİTTİ</div>
          <h2>${escapeHtml(st.winner)}</h2>
          <p>${escapeHtml(WIN_REASONS[st.winner])}</p>
        </div>
        <div class="win-stage ${st.winner === WINNERS.VIRUS ? 'bad' : ''}">
          <span class="clap-hand">👏</span>
          <div class="tv-winners">${winners.map(p => `<div>${avatar(p)}<b>${escapeHtml(p.name)}</b></div>`).join('')}</div>
          <span class="clap-hand right">👏</span>
        </div>
      `;
      showLayer('tvWin');
    }
  };
}

function scoreScene(room, st, list) {
  return {
    show() {
      const rows = standings(room.scores);
      const columns = rows.length <= 5 ? 1 : rows.length <= 20 ? 2 : 3;
      const perColumn = Math.ceil(rows.length / columns);
      $('tvStandings').className = `cols-${columns}`;
      $('tvStandings').style.setProperty('--rows', perColumn);
      $('tvStandings').style.setProperty('--count', rows.length); // dikey ekranda tek sütun
      $('tvStandings').innerHTML = rows.map((s, i) => {
        const gained = st.points && st.points[s.id] ? Number(st.points[s.id].total) : 0;
        return `
          <div class="p-card tv-rank" style="--wait:${Math.round(((rows.length - 1 - i) * REVEAL_MS) / rows.length)}ms">
            <span>${['🥇', '🥈', '🥉'][s.rank - 1] || s.rank}</span>
            ${avatar(list.find(p => p.id === s.id) || s)}
            <b>${escapeHtml(s.name)}</b>
            <em>${gained ? `+${gained}` : ''}</em>
            <strong>${Number(s.total)}</strong>
          </div>
        `;
      }).join('');
      showLayer('tvScores');
    }
  };
}

function startScenes(room, st, list) {
  const scenes = [];
  if (st.phase === 'night' && st.round === 1 && room.matchRoles) scenes.push(introScene(room.matchRoles));
  if (st.summary.ejected) scenes.push({ ms: EJECT_MS, show: () => showLayer(null) });
  if (st.phase === 'day' || st.phase === 'ended') {
    Object.values(st.events || {}).forEach(event => scenes.push(...eventScene(event, list)));
  }
  if (st.summary.ballots) scenes.push(votesScene(st.summary.ballots, list, st.winner ? LAST_VOTES_MS : VOTES_MS));
  if (st.winner) rememberScores(room);
  if (st.winner) scenes.push(winScene(st, list), rolesScene(list), scoreScene(room, st, list));
  runScenes(scenes);
}

// --- Oyuncu kartları ---
const badge = (cls, text) => `<span class="crew-badge ${cls}">${escapeHtml(text)}</span>`;

function badgesHtml(p, { room, st }) {
  const badges = [p.alive ? badge('b-alive', 'ONLINE') : badge('b-dead', (p.status || 'ELENDİ').split(' (')[0])];
  const votes = st.summary.tallies && st.summary.tallies[p.id];
  if (votes) badges.push(badge('b-vote', `🗳️ ${votes} OY`));
  if (st.phase === 'vote' && submissions(room, 'votes')[p.id]) badges.push(badge('b-role', '✓ OY VERDİ'));
  else if (st.phase === 'day' && submissions(room, 'skips')[p.id]) badges.push(badge('b-role', '⏭ GEÇTİ'));
  if (ROLES[p.role]) badges.push(badge('b-role', ROLES[p.role].short));
  else if (!p.alive && typeof p.bad === 'boolean') badges.push(badge('b-role', p.bad ? 'Virüs takımı' : 'Virüs değil'));
  else if (st.phase === 'lobby' && room.scores && room.scores[p.id]) badges.push(badge('b-role', `${room.scores[p.id].total} PUAN`));
  return badges.join('');
}

const columnsFor = (count) => (count <= 4 ? 2 : count <= 9 ? 3 : count <= 12 ? 4 : count <= 15 ? 5 : 6);

function renderPlayers(list, context) {
  const grid = $('boardPlayersGrid');
  // Lobide yanda karekod durduğu için sütun sayısı azalır
  grid.style.setProperty('--cols', context.st.phase === 'lobby' ? Math.max(2, columnsFor(list.length) - 1) : columnsFor(list.length));
  setHtml(grid, list.map(p => `
    <div class="p-card tv-player ${p.alive ? '' : 'dead'}">
      ${avatar(p)}
      <div>
        <span class="p-name">${escapeHtml(p.name)}</span>
        <div class="tv-badges">${badgesHtml(p, context)}</div>
      </div>
    </div>
  `).join(''));
}

// Sabahın ayrıntıları olay sahnelerinde gösterildiği için banner kısa tutulur.
function renderBanner(st, round, list) {
  const sum = st.summary;
  const details = {
    lobby: `${list.length} oyuncu hazır`,
    night: 'Herkes telefonundan gizli hamlesini yapıyor',
    day: 'Tartışın! Herkes telefonundan geçerse oylama hemen başlar',
    vote: `Atılmak için en az ${votesNeeded(list.filter(p => p.alive).length)} oy gerekir. Oy vermeyen pas geçmiş sayılır`,
    day_end: sum.ejected ? sum.detail : ''
  };
  $('boardBanner').className = sum.good === false ? 'banner' : 'banner good';
  $('boardDayTag').textContent = sum.phaseLabel || `TUR ${round}`;
  const headlines = { lobby: `ODA KODU ${state.roomCode}`, day: clockText() };
  $('boardHeadline').textContent = headlines[st.phase] || sum.headline;
  $('boardHeadline').classList.toggle('tv-clock', st.phase === 'day');
  $('boardHeadline').classList.toggle('urgent', st.phase === 'day' && isUrgent());
  $('boardDetail').textContent = details[st.phase] || '';
}

const PROGRESS = {
  night: { kind: 'actions', label: 'HAMLE', waitingFor: nightWaiting },
  day: { kind: 'skips', label: 'TARTIŞMAYI GEÇEN', waitingFor: skipWaiting },
  vote: { kind: 'votes', label: 'OY', waitingFor: voteWaiting }
};

function renderProgress(room, phase) {
  const step = PROGRESS[phase];
  toggleHidden('boardProgress', !step);
  if (!step) return;
  const { kind, label, waitingFor } = step;
  const waiting = waitingFor(room);
  const done = waiting.filter(p => submissions(room, kind)[p.id]).length;
  $('boardProgressBar').style.width = `${waiting.length ? (100 * done) / waiting.length : 100}%`;
  const clock = phase === 'day' ? '' : ` • KALAN ${clockText()}`;
  $('boardProgressText').textContent = isHostLate() ? 'KURUCUNUN CİHAZI BEKLENİYOR' : `${label} ${done} / ${waiting.length}${clock}`;
}

// Telefonun kamerasıyla okununca katılma formu kod dolu açılır.
const siteUrl = () => location.origin + location.pathname.replace(/index\.html$/, '');

function renderJoinCard(phase) {
  toggleHidden('boardJoin', phase !== 'lobby');
  if (phase !== 'lobby') return;
  const url = `${siteUrl()}?oda=${state.roomCode}`;
  if ($('boardQr').dataset.url === url) return;
  $('boardQr').dataset.url = url;
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  $('boardQr').innerHTML = qr.createSvgTag({ scalable: true, margin: 2 });
  $('boardUrl').textContent = siteUrl().replace(/^https?:\/\//, '').replace(/\/$/, '');
}

export function renderBoard(room, { st, round, list }) {
  document.body.classList.add('tv');
  toggleHidden('boardWaiting', true);
  toggleHidden('boardSummary', false);
  const aliveCount = list.filter(p => p.alive).length;
  $('boardAliveCount').textContent = aliveCount;
  $('boardDeadCount').textContent = list.length - aliveCount;
  $('boardSummary').classList.toggle('night', st.phase === 'night');
  renderBanner(st, round, list);
  renderJoinCard(st.phase);
  renderPlayers(list, { room, st });
  renderProgress(room, st.phase);

  const key = `${st.matchId}_${st.phase}_${round}`;
  if (key === sceneKey) return;
  sceneKey = key;
  startScenes(room, st, list);
}

// Tahtadan çıkılınca açık kalan sahneleri kapatır.
export function stopBoard() {
  document.body.classList.remove('tv');
  clearTimeout(sceneTimer);
  sceneKey = '';
  showLayer(null);
}

// Ana ekrana dönülünce sayfa yenilendiğinde TV yeniden açılmaz.
export function leaveBoard() {
  stopBoard();
  if (new URLSearchParams(location.search).has('tv')) rememberCode(null);
}

function showBoardForm(code, status) {
  stopBoard();
  $('inputBoardCode').value = code;
  $('boardStatus').textContent = status;
  toggleHidden('boardWaiting', false);
  toggleHidden('boardSummary', true);
  updateTopbar();
}

// Oda henüz açılmadıysa beklemeye devam eder.
export const showBoardMissing = () => showBoardForm(state.roomCode, `${state.roomCode} koduyla açık oda yok. Oda açılırsa kendiliğinden bağlanır.`);

// Kod adres çubuğuna da yazılır: sayfa yenilenince TV aynı odaya döner.
const rememberCode = (code) => history.replaceState(null, '', code ? `?tv=${code}` : location.pathname);

export function openBoard(code) {
  state.roleMode = 'board';
  showScreen('screenBoard');
  if (!code) return showBoardForm('', '');
  state.roomCode = code;
  showBoardForm(code, 'Bağlanıyor...');
  rememberCode(code);
  enterRoom();
}

export function initBoard() {
  $('btnModeBoard').onclick = () => openBoard();
  $('btnBoardConnect').onclick = () => {
    const code = readRoomCode('inputBoardCode');
    if (!code) return showToast('4 haneli kod gir!');
    openBoard(code);
  };
}
