import { ROLES } from '../config.js';
import { state, findPlayer } from '../state.js';
import { checkWin } from '../game/rules.js';
import { publishToBoard } from '../game/summary.js';
import { $ } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';
import { renderWinStage } from '../ui/winStage.js';
import { playEjectionAnimation } from '../ui/ejection.js';

// Oylama sonucunu uygular, kazananı kontrol eder ve gün özetini yayınlar.
export function finishDay({ eliminatedId, headline }) {
  let detail = state.morningText;
  let good = true;
  let ejected = null;

  const v = eliminatedId === null ? null : findPlayer(eliminatedId);
  if (v) {
    const roleLabel = ROLES[v.role].label;
    v.alive = false;
    v.status = 'ATILDI (Oylama)';
    headline = `${v.name} uzaya fırlatıldı!`;
    detail = `${roleLabel} idi • ${state.morningText}`;
    good = v.role === 'HACKER';
    ejected = { id: `${state.round}_${v.id}`, name: v.name, photo: v.photo || '', role: roleLabel };
  }

  const winner = checkWin(state.players);
  $('dayEndBanner').className = good ? 'banner good' : 'banner';
  $('dayEndTag').textContent = winner ? 'OYUN BİTTİ' : `GÜN ${state.round} BİTTİ`;
  $('dayEndTitle').textContent = winner || headline;
  $('dayEndSub').textContent = winner ? `${headline} — ${detail}` : detail;
  $('btnNextNight').classList.toggle('hidden', Boolean(winner));
  $('btnNewMatch').classList.toggle('hidden', !winner);
  renderWinStage('phoneWinStage', winner, state.players);

  showScreen('screenDayEnd');
  playEjectionAnimation(ejected);
  publishToBoard({
    phaseLabel: winner ? 'OYUN BİTTİ' : `GÜN ${state.round} BİTTİ • OYLAMA`,
    headline: winner || headline,
    detail: state.passVotes > 0 ? `${detail} (${state.passVotes} Pas Oyu)` : detail,
    winner,
    good,
    showVotes: true,
    passVotes: state.passVotes,
    ejected
  });
}

export function initDayEnd({ onNextNight, onNewMatch }) {
  $('btnNextNight').onclick = () => { state.round += 1; onNextNight(); };
  $('btnNewMatch').onclick = onNewMatch;
}
