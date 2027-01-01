// Gün sonu ve oyun sonu ekranı.
import { isHost, nextNight, newMatch } from '../game/host.js';
import { $, setHtml, showSendError, toggleHidden } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';
import { renderMatchPoints, renderStandings } from '../ui/scoreTables.js';
import { votesHtml } from '../ui/votes.js';
import { renderWinStage } from '../ui/winStage.js';
import { rememberScores } from './info.js';

export function renderDayEnd(room, { st, round, list }) {
  const host = isHost(room);
  const sum = st.summary;
  $('dayEndBanner').className = sum.good ? 'banner good' : 'banner';
  $('dayEndTag').textContent = st.winner ? 'OYUN BİTTİ' : `GÜN ${round} BİTTİ`;
  $('dayEndTitle').textContent = sum.headline;
  $('dayEndSub').textContent = sum.detail || '';
  renderWinStage('phoneWinStage', st, list);
  toggleHidden('phoneVotes', !sum.ballots);
  if (sum.ballots) setHtml($('phoneVotesBody'), votesHtml(sum.ballots, list).html);
  toggleHidden('phoneScores', !st.winner);
  if (st.winner) {
    rememberScores(room);
    renderMatchPoints($('matchPoints'), st.points, list);
    renderStandings($('phoneStandings'), room.scores);
  }
  toggleHidden('btnHostNextNight', !host || st.winner);
  toggleHidden('btnHostNewMatch', !host || !st.winner);
  toggleHidden('endWaitText', host);
  showScreen('screenDayEnd');
}

export function initDayEnd() {
  const run = (action) => async () => { if (!await action()) showSendError(); };
  $('btnHostNextNight').onclick = run(nextNight);
  $('btnHostNewMatch').onclick = run(newMatch);
}
