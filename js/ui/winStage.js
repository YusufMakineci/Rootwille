import { $ } from './dom.js';

export function renderWinStage(containerId, winner, list) {
  const el = $(containerId);
  if (!winner) { el.classList.add('hidden'); el.innerHTML = ''; return; }
  const isBadWin = winner.includes('IMPOSTOR');
  const winners = list.filter(p => isBadWin ? p.role === 'HACKER' : p.role !== 'HACKER');
  el.classList.remove('hidden');
  el.innerHTML = `<span class="clap-hand">👏</span>` + winners.map(w => `
    <div class="text-center">
      ${w.photo ? `<img src="${w.photo}" class="win-avatar-img ${isBadWin ? 'bad' : ''}" />` : `<div class="win-avatar-img ${isBadWin ? 'bad' : ''}" style="display:flex;align-items:center;justify-content:center;font-size:24px;">${isBadWin ? '🔪' : '🧑‍🚀'}</div>`}
      <div style="font-size:12px;font-weight:900;margin-top:4px;">${w.name}</div>
    </div>
  `).join('') + `<span class="clap-hand right">👏</span>`;
}
