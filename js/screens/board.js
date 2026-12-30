// Tahta / TV ekranı: odayı yalnızca izler. Oyuncular köyün evleridir.
import { ROLES, WIN_SCENES } from '../config.js';
import { state, randomRoomCode } from '../state.js';
import { nightWaiting, skipWaiting, voteWaiting, submissions } from '../game/host.js';
import { standings } from '../game/score.js';
import { enterRoom } from '../services/roomSync.js';
import { $, escapeHtml, setHtml, showToast, readRoomCode, toggleHidden, houseHtml, windowHtml } from '../ui/dom.js';
import { clockText, isUrgent } from '../ui/countdown.js';
import { showScreen, setScene, updateTopbar } from '../ui/router.js';

const EJECT_MS = 4700; // effects.js'teki fırlatma animasyonu
const EVENT_MS = 3600;
const WIN_MS = 10000;
const REVEAL_MS = 4000; // sıralamanın sondan başa açılma süresi

const LAYERS = ['tvEvent', 'tvWin', 'tvScores'];
const EVENTS = {
  hack: { text: 'hacklendi ve sistemden düştü.' },
  shot: { text: 'Gri Şapka tarafından vuruldu.' },
  revive: { text: 'yedekten geri yüklendi!' },
  saved: { title: 'Saldırı engellendi', text: 'Antivirüs işini yaptı, kimse ölmedi.' },
  quiet: { title: 'Sakin bir gece', text: 'Kimse ölmedi.' }
};

// --- Sahne sırası: olaylar -> kazanan -> genel sıralama ---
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
      $('tvEvent').className = `tv-layer hidden ev-${type}`;
      $('tvEvent').innerHTML = `
        <div class="tv-event">
          <div class="tv-event-text"><h2>${escapeHtml(player ? player.name : event.title)}</h2><p>${event.text}</p></div>
          <div class="tv-event-art">${player ? `<div class="house">${windowHtml(player)}</div>` : ''}</div>
        </div>
      `;
      showLayer('tvEvent');
    }
  }];
}

function winScene(st, list) {
  return {
    ms: WIN_MS,
    show() {
      const winners = list.filter(p => st.winners && st.winners[p.id]);
      $('tvWin').innerHTML = `
        <div class="tv-win">
          <h2>${escapeHtml(st.winner)}</h2>
          <p>Oyun bitti</p>
          ${villageHtml(winners.map(p => ({ ...p, alive: true })))}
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
      $('tvStandings').innerHTML = rows.map((s, i) => {
        const gained = st.points && st.points[s.id] ? Number(st.points[s.id].total) : 0;
        return `
          <div class="tv-rank r${s.rank}" style="--wait:${Math.round(((rows.length - 1 - i) * REVEAL_MS) / rows.length)}ms">
            <span>${s.rank}</span>
            ${windowHtml(list.find(p => p.id === s.id) || s)}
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
  if (st.summary.ejected) scenes.push({ ms: EJECT_MS, show: () => showLayer(null) });
  if (st.phase === 'day' || st.phase === 'ended') {
    Object.values(st.events || {}).forEach(event => scenes.push(...eventScene(event, list)));
  }
  if (st.winner) scenes.push(winScene(st, list), scoreScene(room, st, list));
  runScenes(scenes);
}

// --- Köy ---
// Evler sokaklara bölünür ki 15 kişi de uzaktan okunacak boyda kalsın.
const streetsFor = (count) => (count <= 6 ? 1 : count <= 16 ? 2 : 3);

function villageHtml(list, noteFor = () => '') {
  const rows = streetsFor(list.length);
  const perRow = Math.ceil(list.length / rows);
  const streets = Array.from({ length: rows }, (_, i) => list.slice(i * perRow, (i + 1) * perRow));
  return `<div class="tv-village" style="--rows:${rows}">${streets.map(street =>
    `<div class="tv-street">${street.map(p => houseHtml(p, noteFor(p))).join('')}</div>`).join('')}</div>`;
}

// Evin altındaki tek satır: elenenin rolü, aldığı oy veya hamlesini yapıp yapmadığı.
function noteHtml(p, { room, st }) {
  const votes = st.summary.tallies && st.summary.tallies[p.id];
  const notes = [];
  if (ROLES[p.role]) notes.push(ROLES[p.role].short);
  if (votes) notes.push(`${votes} oy`);
  if (st.phase === 'lobby' && room.scores && room.scores[p.id]) notes.push(`${room.scores[p.id].total} puan`);
  if (notes.length) return `<small>${escapeHtml(notes.join(', '))}</small>`;
  if (st.phase === 'vote' && submissions(room, 'votes')[p.id]) return '<small class="done">Oy verdi</small>';
  if (st.phase === 'day' && submissions(room, 'skips')[p.id]) return '<small class="done">Geçti</small>';
  return '';
}

// Sabahın ayrıntıları olay sahnelerinde gösterildiği için başlık kısa tutulur.
function renderHead(st, round, list) {
  const sum = st.summary;
  const heads = {
    lobby: ['Oda kodu', state.roomCode, `${list.length} oyuncu köyde. Telefonundan katıl!`],
    night: ['', `Gece ${round}`, 'Herkes telefonundan gizli hamlesini yapıyor.'],
    day: ['Tartışma', clockText(), 'Kim virüs? Herkes telefonundan geçerse oylama hemen başlar.'],
    vote: ['', 'Oylama', 'Telefonundan gizlice oy ver.'],
    day_end: [`Gün ${round} bitti`, sum.headline, sum.ejected ? `Rolü: ${sum.ejected.role}` : '']
  };
  const [tag, headline, detail] = heads[st.phase] || ['', sum.headline, ''];
  $('boardDayTag').textContent = tag;
  $('boardHeadline').textContent = headline;
  $('boardHeadline').classList.toggle('long', headline.length > 12);
  $('boardHeadline').classList.toggle('urgent', st.phase === 'day' && isUrgent());
  $('boardDetail').textContent = detail;
}

const PROGRESS = {
  night: { kind: 'actions', label: 'Hamle', waitingFor: nightWaiting },
  day: { kind: 'skips', label: 'Geçen', waitingFor: skipWaiting },
  vote: { kind: 'votes', label: 'Oy', waitingFor: voteWaiting }
};

function renderProgress(room, phase) {
  const step = PROGRESS[phase];
  toggleHidden('boardProgress', !step);
  if (!step) return;
  const { kind, label, waitingFor } = step;
  const waiting = waitingFor(room);
  const done = waiting.filter(p => submissions(room, kind)[p.id]).length;
  $('boardProgressBar').style.width = `${waiting.length ? (100 * done) / waiting.length : 100}%`;
  $('boardProgressText').textContent = `${label} ${done} / ${waiting.length}`;
}

const BOARD_SCENES = { lobby: 'lobby', night: 'night', day: 'day', vote: 'vote', day_end: 'dusk' };

export function renderBoard(room, { st, round, list }) {
  document.body.classList.add('tv');
  toggleHidden('boardWaiting', true);
  toggleHidden('boardSummary', false);
  const aliveCount = list.filter(p => p.alive).length;
  $('boardAliveCount').textContent = aliveCount;
  $('boardDeadCount').textContent = list.length - aliveCount;
  setScene(st.winner ? WIN_SCENES[st.winner] : BOARD_SCENES[st.phase]);
  renderHead(st, round, list);
  setHtml($('boardPlayersGrid'), villageHtml(list, p => noteHtml(p, { room, st })));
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

export function showBoardWaiting() {
  stopBoard();
  setScene('form');
  $('inputBoardCode').value = state.roomCode;
  $('boardCodeText').textContent = state.roomCode;
  toggleHidden('boardWaiting', false);
  toggleHidden('boardSummary', true);
  updateTopbar();
}

function watch(code) {
  state.roomCode = code;
  showBoardWaiting();
  enterRoom();
}

export function initBoard() {
  $('btnModeBoard').onclick = () => {
    state.roleMode = 'board';
    showScreen('screenBoard');
    watch(state.roomCode);
  };
  $('btnBoardConnect').onclick = () => {
    const code = readRoomCode('inputBoardCode');
    if (!code) return showToast('4 haneli kod gir!');
    watch(code);
  };
  $('btnBoardChangeCode').onclick = () => watch(randomRoomCode());
}
