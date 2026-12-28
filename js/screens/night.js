import { ROLES } from '../config.js';
import { state, findPlayer, alivePlayers } from '../state.js';
import { publishToBoard } from '../game/summary.js';
import { $, showToast, renderTargets } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';
import { openLock } from './lock.js';

let onNightOver = () => {};

const currentPlayer = () => findPlayer(state.turnQueue[state.turnIdx]);

export function startNight() {
  state.hackerTarget = null;
  state.protectedTarget = null;
  state.turnQueue = alivePlayers().map(p => p.id);
  state.turnIdx = 0;
  publishToBoard({
    phaseLabel: `GECE ${state.round} BAŞLADI`,
    headline: `🌙 GECE ${state.round} BAŞLADI`,
    detail: 'Herkes sırayla telefonunu alıp gizli görevini yapıyor...'
  });
  openTurn();
}

function openTurn() {
  const p = currentPlayer();
  if (!p) return onNightOver();
  openLock(p, `GECE ${state.round}`, openAction);
}

function canTarget(actor, target) {
  if (actor.role === 'HACKER') return target.role !== 'HACKER';
  if (actor.role === 'ANALYST') return target.id !== actor.id;
  return actor.role === 'ANTIVIRUS'; // doktor kendini de koruyabilir
}

const CONFIRM_LABELS = { ENGINEER: 'TAMAM & DEVRET', ANALYST: 'TARA' };

function openAction() {
  const p = currentPlayer();
  const r = ROLES[p.role];
  state.selectedId = null;
  state.scanDone = false;
  $('roleBanner').className = r.isBad ? 'banner' : 'banner good';
  $('actionRoleTag').textContent = r.label;
  $('actionPlayerName').textContent = p.name;
  $('actionDesc').textContent = r.desc;
  $('actionFeedback').classList.add('hidden');
  $('btnConfirmAction').textContent = CONFIRM_LABELS[p.role] || 'ONAYLA & DEVRET';

  const targets = alivePlayers().filter(t => canTarget(p, t));
  renderTargets($('actionTargets'), targets, r.isBad ? 'danger-sel' : 'selected', (t) => {
    if (state.scanDone) return false;
    state.selectedId = t.id;
  });
  showScreen('screenAction');
}

function showScanResult() {
  const t = findPlayer(state.selectedId);
  const isHacker = t.role === 'HACKER';
  const fb = $('actionFeedback');
  fb.className = isHacker ? 'banner mt-3' : 'banner good mt-3';
  fb.textContent = isHacker ? `⚠️ ${t.name} = IMPOSTOR!` : `✓ ${t.name} = TEMİZ`;
  state.scanDone = true;
  $('btnConfirmAction').textContent = 'TAMAM & DEVRET';
}

function confirmAction() {
  const { role } = currentPlayer();
  if (role === 'HACKER') {
    if (state.selectedId === null) return showToast('Önce bir hedef seç!');
    state.hackerTarget = state.selectedId;
  } else if (role === 'ANTIVIRUS') {
    if (state.selectedId === null) return showToast('Önce koruyacağın kişiyi seç!');
    state.protectedTarget = state.selectedId;
  } else if (role === 'ANALYST' && !state.scanDone) {
    if (state.selectedId === null) return showToast('Önce tarayacağın kişiyi seç!');
    return showScanResult();
  }
  state.turnIdx += 1;
  openTurn();
}

export function initNight({ onDone }) {
  onNightOver = onDone;
  $('btnConfirmAction').onclick = confirmAction;
}
