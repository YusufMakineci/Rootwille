// Gün sonu ve oyun sonu ekranı.
import { WIN_SCENES } from '../config.js';
import { isHost, nextNight, newMatch } from '../game/host.js';
import { $, showSendError, toggleHidden } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';
import { renderMatchPoints, renderStandings } from '../ui/scoreTables.js';
import { renderWinStage } from '../ui/winStage.js';

export function renderDayEnd(room, { st, round, list }) {
  const host = isHost(room);
  const sum = st.summary;
  $('dayEndTag').textContent = st.winner ? 'Oyun bitti' : `Gün ${round} bitti`;
  $('dayEndTitle').textContent = sum.headline;
  $('dayEndSub').textContent = sum.detail || '';
  renderWinStage('phoneWinStage', st, list);
  toggleHidden('phoneScores', !st.winner);
  if (st.winner) {
    renderMatchPoints($('matchPoints'), st.points, list);
    renderStandings($('phoneStandings'), room.scores);
  }
  toggleHidden('btnHostNextNight', !host || st.winner);
  toggleHidden('btnHostNewMatch', !host || !st.winner);
  toggleHidden('endWaitText', host);
  showScreen('screenDayEnd', st.winner ? WIN_SCENES[st.winner] : 'dusk');
}

export function initDayEnd() {
  const run = (action) => async () => { if (!await action()) showSendError(); };
  $('btnHostNextNight').onclick = run(nextNight);
  $('btnHostNewMatch').onclick = run(newMatch);
}
