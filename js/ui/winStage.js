import { $ } from './dom.js';

export function renderWinStage(containerId, winner, players) {
  const el = $(containerId);
  if (!el) return;
  if (!winner) {
    el.classList.add('hidden');
    el.innerHTML = '';
    return;
  }
  const isBadWin = winner.includes('IMPOSTOR');
  const winners = (players || []).filter(p => {
    const r = (p.role || '').toUpperCase();
    const bad = r === 'HACKER' || r.includes('IMPOSTOR');
    return isBadWin ? bad : !bad;
  });
  el.classList.remove('hidden');
  el.innerHTML = `
    <span class="clap-hand">👏</span>
    <div class="win-avatars">
      ${winners.map(w => `
        <div class="win-avatar-card">
          ${w.photo
            ? `<img src="${w.photo}" class="win-avatar-img ${isBadWin ? 'bad' : ''}" alt="${w.name}" />`
            : `<div class="win-avatar-img ${isBadWin ? 'bad' : ''}" style="display:flex;align-items:center;justify-content:center;font-size:28px;">${isBadWin ? '🔪' : '🧑‍🚀'}</div>`}
          <span>${w.name}</span>
        </div>
      `).join('')}
    </div>
    <span class="clap-hand right">👏</span>
  `;
}
