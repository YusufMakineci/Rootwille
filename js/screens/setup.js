import { MAX_PLAYERS, MIN_PLAYERS } from '../config.js';
import { state, randomRoomCode } from '../state.js';
import { getDist, dealPlayers } from '../game/rules.js';
import { playGameStartSound } from '../services/audio.js';
import { $, showToast } from '../ui/dom.js';
import { showScreen, updateRoomPill } from '../ui/router.js';

export function openSetup() {
  renderSetupPlayers();
  showScreen('screenSetup');
}

function renderSetupPlayers() {
  const wrap = $('playerInputs');
  wrap.innerHTML = '';
  state.names.forEach((name, idx) => {
    const row = document.createElement('div');
    row.className = 'player-row';
    row.innerHTML = `<input value="${name}" placeholder="Oyuncu ${idx + 1}" />` +
      (state.names.length > MIN_PLAYERS ? `<button class="x-btn">×</button>` : '');
    row.querySelector('input').oninput = (e) => { state.names[idx] = e.target.value; };
    const x = row.querySelector('.x-btn');
    if (x) x.onclick = () => { state.names.splice(idx, 1); renderSetupPlayers(); };
    wrap.appendChild(row);
  });
  renderRoleCounts();
}

function renderRoleCounts() {
  const d = getDist(state.names.length, state.customRoles);
  state.customRoles = { hackers: d.hackers, antivirus: d.antivirus, analyst: d.analyst };
  $('cntImp').textContent = d.hackers;
  $('cntDoc').textContent = d.antivirus;
  $('cntAna').textContent = d.analyst;
  $('cntCrew').textContent = d.engineers;
  $('roleDistText').textContent = `${d.hackers} Impostor • ${d.antivirus} Doktor • ${d.analyst} Analist • ${d.engineers} Crewmate`;
}

function adjustRole(key, delta) {
  const next = state.customRoles[key] + delta;
  if (key === 'hackers' && next < 1) return showToast('En az 1 Impostor olmalı!');
  if (next < 0) return;
  const test = { ...state.customRoles, [key]: next };
  if (test.hackers + test.antivirus + test.analyst > state.names.length) {
    return showToast('Rol sayısı oyuncu sayısını geçemez!');
  }
  state.customRoles = test;
  renderSetupPlayers();
}

export function initSetup({ onStart }) {
  $('btnModePhone').onclick = () => {
    $('inputPhoneCode').value = state.roomCode;
    openSetup();
  };

  $('btnRandCode').onclick = () => {
    state.roomCode = randomRoomCode();
    $('inputPhoneCode').value = state.roomCode;
    updateRoomPill();
  };

  $('btnAddPlayer').onclick = () => {
    if (state.names.length >= MAX_PLAYERS) return showToast(`En fazla ${MAX_PLAYERS} oyuncu!`);
    state.names.push('Oyuncu ' + (state.names.length + 1));
    renderSetupPlayers();
  };

  $('btnImpMinus').onclick = () => adjustRole('hackers', -1);
  $('btnImpPlus').onclick = () => adjustRole('hackers', 1);
  $('btnDocMinus').onclick = () => adjustRole('antivirus', -1);
  $('btnDocPlus').onclick = () => adjustRole('antivirus', 1);
  $('btnAnaMinus').onclick = () => adjustRole('analyst', -1);
  $('btnAnaPlus').onclick = () => adjustRole('analyst', 1);

  $('btnStartGame').onclick = () => {
    const code = ($('inputPhoneCode').value || '').replace(/\D/g, '').slice(0, 4);
    if (code.length === 4) state.roomCode = code;
    const names = state.names.map((n, i) => (n || '').trim() || ('Oyuncu ' + (i + 1)));
    state.players = dealPlayers(names, state.customRoles);
    state.round = 1;
    updateRoomPill();
    playGameStartSound();
    onStart();
  };
}
