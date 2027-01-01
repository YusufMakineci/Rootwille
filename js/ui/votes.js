// "Kim kime oy verdi": oy alan her oyuncunun altında ona oy verenlerin yüzleri. Telefon ve TV aynı içeriği kullanır.
import { escapeHtml, avatarHtml } from './dom.js';

const face = (p) => `<span class="vote-face">${avatarHtml(p, 'vote-avatar')}<small>${escapeHtml(p.name)}</small></span>`;

export function votesHtml(ballots, list) {
  const voters = {};
  Object.entries(ballots || {}).forEach(([id, target]) => {
    const voter = list.find(p => p.id === id);
    if (voter) (voters[target] = voters[target] || []).push(voter);
  });
  const cards = list.filter(p => voters[p.id]).sort((a, b) => voters[b.id].length - voters[a.id].length).map(p => `
    <div class="p-card vote-card">
      <div class="vote-target">${avatarHtml(p, 'vote-avatar')}<b>${escapeHtml(p.name)}</b><em>${voters[p.id].length} OY</em></div>
      <div class="vote-faces">${voters[p.id].map(face).join('')}</div>
    </div>
  `);
  const pass = voters.PASS ? `
    <div class="p-card vote-card vote-pass">
      <div class="vote-target"><b>PAS GEÇENLER</b><em>${voters.PASS.length}</em></div>
      <div class="vote-faces">${voters.PASS.map(face).join('')}</div>
    </div>
  ` : '';
  return { html: `<div class="vote-cards">${cards.join('')}</div>${pass}`, count: cards.length };
}
