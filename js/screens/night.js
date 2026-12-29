import { ROLES } from '../config.js';
import { state, uid } from '../state.js';
import { currentRound, nightActions, nightActors } from '../game/rules.js';
import { tryResolveNight } from '../game/resolve.js';
import { dbGet, dbPatch } from '../services/roomStore.js';
import { applyRoom, refreshRoom } from '../services/roomSync.js';
import { $, showToast, renderTargets } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';

const CONFIRM_LABELS = { ENGINEER: 'GECEYİ ONAYLA', ANALYST: 'TARA & GÖNDER' };

export function renderNight(room, { round, list }) {
  const me = room.players && room.players[uid];
  const isHost = room.hostId === uid;
  const actions = nightActions(room, round);

  $('nightPhaseTag').textContent = `GECE ${round}`;
  if (me && me.alive) renderMyAction(room, me, list, actions[uid] !== undefined);
  else renderSpectator(me);

  const actors = nightActors(list);
  const doneCount = actors.filter(a => actions[a.id] !== undefined).length;
  $('nightProgressText').textContent = `Gece aksiyonu: ${doneCount} / ${actors.length} tamamlandı`;
  $('btnHostForceResolveNight').classList.toggle('hidden', !isHost);
  showScreen('screenNight');
  if (isHost) tryResolveNight(room);
}

function renderSpectator(me) {
  $('actionRoleTag').textContent = 'İZLEYİCİ';
  $('actionPlayerName').textContent = me ? me.name : 'Oyuncu';
  $('actionDesc').textContent = 'Sistemden düştün. Gece bitene kadar bekle.';
  $('actionTargets').innerHTML = '';
  $('btnConfirmAction').classList.add('hidden');
}

function renderMyAction(room, me, list, alreadySent) {
  const r = ROLES[me.role];
  $('roleBanner').className = r.isBad ? 'banner' : 'banner good';
  $('actionRoleTag').textContent = r.label;
  $('actionPlayerName').textContent = me.name;
  $('actionDesc').textContent = r.desc;

  const canPick = me.role !== 'ENGINEER' && !alreadySent && !state.scannedResult;
  const targets = canPick ? list.filter(t => t.alive && (me.role !== 'ANALYST' || t.id !== uid)) : [];
  renderTargets($('actionTargets'), targets, state.selectedTarget, r.isBad ? 'danger-sel' : 'selected', (id) => {
    state.selectedTarget = id;
    applyRoom(room);
  });

  const scan = state.scannedResult;
  if (scan) {
    $('actionFeedback').className = scan.isBad ? 'banner mt-3' : 'banner good mt-3';
    $('actionFeedback').textContent = scan.text;
  }
  $('actionFeedback').classList.toggle('hidden', !scan);

  $('btnConfirmAction').classList.remove('hidden');
  $('btnConfirmAction').disabled = alreadySent;
  $('btnConfirmAction').textContent = alreadySent ? '✓ AKSİYON GÖNDERİLDİ' : (CONFIRM_LABELS[me.role] || 'HEDEFİ GÖNDER');
}

async function submitAction() {
  const room = await dbGet(state.roomCode);
  if (!room) return;
  const me = room.players[uid];
  if (!me || !me.alive) return;

  const targetId = state.selectedTarget;
  if (me.role !== 'ENGINEER' && !targetId) return showToast('Önce bir hedef seç!');
  if (me.role === 'ANALYST') {
    const target = room.players[targetId];
    const isBad = target.role === 'HACKER';
    state.scannedResult = { isBad, text: isBad ? `⚠️ ${target.name} = IMPOSTOR!` : `✓ ${target.name} = TEMİZ` };
  }
  await dbPatch(state.roomCode, `nights/${currentRound(room)}/actions/${uid}`, { targetId: targetId || null, at: Date.now() });
  state.selectedTarget = null;
  await refreshRoom();
}

async function forceResolve() {
  await dbPatch(state.roomCode, 'state/forceResolveNight', true);
  await tryResolveNight(await dbGet(state.roomCode));
}

export function initNight() {
  $('btnConfirmAction').onclick = submitAction;
  $('btnHostForceResolveNight').onclick = forceResolve;
}
