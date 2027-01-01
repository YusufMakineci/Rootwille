// Gündüz: sabah raporu, gizli rapor, süreli tartışma ve ardından gizli oylama.
import { ROLES } from '../config.js';
import { state, uid } from '../state.js';
import { isHost, forceResolve, skipWaiting, voteWaiting, submissions } from '../game/host.js';
import { myProfile, submitSkip, submitVote } from '../game/player.js';
import { votesNeeded } from '../game/rules.js';
import { getRoom, render } from '../services/roomSync.js';
import { $, showSendError, renderTargets, toggleHidden } from '../ui/dom.js';
import { clockText, isUrgent, isHostLate } from '../ui/countdown.js';
import { showScreen } from '../ui/router.js';

let sending = false;

export function renderDay(room, { st, me, list }) {
  const voting = st.phase === 'vote';
  $('dayPhaseTag').textContent = voting ? 'GÜNDÜZ • OYLAMA' : 'GÜNDÜZ • TARTIŞMA';
  $('morningBanner').className = st.morningGood ? 'banner good' : 'banner';
  $('morningTitle').textContent = st.morningGood ? 'KİMSE ÖLMEDİ!' : 'SABOTAGE!';
  $('morningSub').textContent = st.morningText || '';
  renderPrivateReport(room, me);
  $('discussClock').textContent = clockText();
  $('discussClock').classList.toggle('urgent', isUrgent());
  toggleHidden('discussArea', voting);
  toggleHidden('voteArea', !voting);
  if (voting) renderVote(room, list);
  else renderDiscussion(room, me);

  toggleHidden('btnHostForceResolveVote', !isHost(room));
  $('btnHostForceResolveVote').textContent = voting ? 'KURUCU: OYLAMAYI BİTİR' : 'KURUCU: TARTIŞMAYI ATLA';
  showScreen('screenDay');
}

function renderDiscussion(room, me) {
  const skips = submissions(room, 'skips');
  const waiting = skipWaiting(room);
  toggleHidden('btnSkipDiscuss', !me || !me.alive);
  $('btnSkipDiscuss').textContent = skips[uid] ? '✓ GEÇTİN (VAZGEÇ)' : 'TARTIŞMAYI GEÇ';
  $('discussStatusText').textContent = `Geçen: ${waiting.filter(p => skips[p.id]).length} / ${waiting.length}. Herkes geçerse oylama hemen başlar.`;
}

function renderVote(room, list) {
  const votes = submissions(room, 'votes');
  const waiting = voteWaiting(room);
  const voted = Boolean(votes[uid]);
  const canVote = !voted && waiting.some(p => p.id === uid);
  const targets = canVote ? list.filter(p => p.alive && p.id !== uid) : [];
  renderTargets($('voteTargets'), targets, state.selectedVote, 'danger-sel', (id) => {
    state.selectedVote = id;
    render();
  });
  const alive = list.filter(p => p.alive).length;
  $('voteRule').textContent = `Birinin atılması için ${alive} kişiden en az ${votesNeeded(alive)} oy gerekir. Oy vermeyen pas geçmiş sayılır, eşitlikte kimse atılmaz. Kimin kime oy verdiği oylama bitince açıklanır.`;
  $('btnPassVote').disabled = !canVote;
  $('btnConfirmVote').disabled = !canVote || !state.selectedVote;

  const progress = isHostLate() ? 'Süre doldu, kurucunun cihazı bekleniyor.' : `Oylar: ${waiting.filter(p => votes[p.id]).length} / ${waiting.length}`;
  $('voteStatusText').textContent = voted ? `✓ Oyun kaydedildi. ${progress}` : progress;
}

// Düğme herkeste aynı görünür; raporu olanlar dışarıdan anlaşılmaz.
function renderPrivateReport(room, me) {
  const profile = me && me.alive ? myProfile(room) : null;
  const open = Boolean(profile) && state.secretShown;
  toggleHidden('btnDaySecret', !profile);
  $('btnDaySecret').textContent = open ? '🙈 GİZLE' : '👁 ROLÜM VE GİZLİ RAPORUM';
  toggleHidden('daySecret', !open);
  if (open) $('daySecret').textContent = [ROLES[profile.role].label, ...(profile.notes.length ? profile.notes : ['Yeni bir bilgi yok.'])].join('\n');
}

async function send(submit) {
  if (sending) return;
  sending = true;
  try {
    if (!await submit()) showSendError();
  } finally {
    sending = false;
  }
}

export function initDay() {
  $('btnDaySecret').onclick = () => {
    state.secretShown = !state.secretShown;
    render();
  };
  $('btnSkipDiscuss').onclick = () => send(() => submitSkip(!submissions(getRoom(), 'skips')[uid]));
  const vote = (target) => {
    if (target && !submissions(getRoom(), 'votes')[uid]) send(() => submitVote(target));
  };
  $('btnPassVote').onclick = () => vote('PASS');
  $('btnConfirmVote').onclick = () => vote(state.selectedVote);
  $('btnHostForceResolveVote').onclick = () => {
    const question = getRoom().state.phase === 'vote' ? 'Oy vermeyenler pas geçmiş sayılacak. Oylama bitirilsin mi?' : 'Tartışma atlanıp oylamaya geçilsin mi?';
    if (window.confirm(question)) forceResolve();
  };
}
