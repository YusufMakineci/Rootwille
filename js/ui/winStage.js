import { $, setHtml, houseHtml, toggleHidden } from './dom.js';

// Kazananların evleri; ölmüş olsalar da ışıkları yanar.
export function renderWinStage(containerId, st, list) {
  toggleHidden(containerId, !st.winner);
  if (!st.winner) return;
  const winners = list.filter(p => st.winners && st.winners[p.id]);
  setHtml($(containerId), winners.map(p => houseHtml({ ...p, alive: true })).join(''));
}
