import { WINNERS } from '../config.js';
import { $, avatarHtml, escapeHtml, setHtml, toggleHidden } from './dom.js';

export function renderWinStage(containerId, st, list) {
  toggleHidden(containerId, !st.winner);
  if (!st.winner) return;
  const cls = 'win-avatar-img' + (st.winner === WINNERS.VIRUS ? ' bad' : '');
  const winners = list.filter(p => st.winners && st.winners[p.id]);
  setHtml($(containerId), `<span class="clap-hand">👏</span>` + winners.map(w => `
      <div class="text-center">
        ${avatarHtml(w, cls)}
        <div style="font-size:12px;font-weight:900;margin-top:4px;">${escapeHtml(w.name)}</div>
      </div>
    `).join('') + `<span class="clap-hand right">👏</span>`);
}
