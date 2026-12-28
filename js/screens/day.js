import { state, findPlayer } from '../state.js';
import { publishToBoard } from '../game/summary.js';
import { playRoosterSound } from '../services/audio.js';
import { $ } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';

// Gece seçimlerini uygular ve sabah raporunu gösterir.
export function openMorning() {
  let text = 'Antivirüs saldırıyı engelledi — kimse ölmedi!';
  let good = true;
  if (state.hackerTarget !== null && state.hackerTarget !== state.protectedTarget) {
    const v = findPlayer(state.hackerTarget);
    if (v) {
      v.alive = false;
      v.status = 'OFFLINE (Gece)';
      text = `${v.name} gece hacklendi ve sistemden düştü!`;
      good = false;
    }
  }
  state.morningText = text;
  $('morningBanner').className = good ? 'banner good' : 'banner';
  $('morningTitle').textContent = good ? 'KİMSE ÖLMEDİ!' : 'SABOTAGE!';
  $('morningSub').textContent = text;
  showScreen('screenDay');
  publishToBoard({
    phaseLabel: `GÜNDÜZ • GÜN ${state.round}`,
    headline: good ? '☀️ SABAH OLDU — KİMSE ÖLMEDİ!' : '🚨 SABAH RAPORU — SABOTAGE!',
    detail: text,
    good
  });
  playRoosterSound();
}

export function initDay({ onStartVote }) {
  $('btnStartSecretVote').onclick = onStartVote;
}
