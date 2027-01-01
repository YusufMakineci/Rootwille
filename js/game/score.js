// Puanlama. Maç sürerken biriken başarılar yalnızca kurucunun şifreli kasasında durur;
// oyuncu kendi puanını görseydi, örneğin oy verdiği kişinin virüs olduğunu anlardı.
import { WINNERS } from '../config.js';

// Az kazanan taraflar daha çok puan alır ki rolü şans eseri gelen herkesin ödül şansı benzer olsun.
export const WIN_POINTS = { [WINNERS.VILLAGE]: 2, [WINNERS.VIRUS]: 6, [WINNERS.JESTER]: 10 };

// Maç içindeki bireysel başarılar (feat).
export const FEATS = {
  vote: { points: 1, label: 'Virüse oy' },
  scan: { points: 1, label: 'Virüs bulma' },
  revive: { points: 1, label: 'Köylü geri getirme' },
  shot: { points: 2, label: 'Virüs vurma' },
  save: { points: 2, label: 'Hayat kurtarma' }
};

// stats: { [oyuncu]: { [feat]: sayı }, scanned: { 'analist_hedef': true } }
export function addFeats(stats, feats) {
  const next = structuredClone(stats || {});
  feats.forEach(({ id, type, target }) => {
    if (type === 'scan') {
      // Aynı virüsü tekrar taramak yeniden puan getirmez
      const key = `${id}_${target}`;
      next.scanned = next.scanned || {};
      if (next.scanned[key]) return;
      next.scanned[key] = true;
    }
    next[id] = next[id] || {};
    next[id][type] = (next[id][type] || 0) + 1;
  });
  return next;
}

// { [oyuncu]: { total, win, feats: { vote: 2 } } }
export function matchPoints(playerIds, stats, winner, winners) {
  return Object.fromEntries(playerIds.map(id => {
    const feats = stats[id] || {};
    const win = winners.includes(id) ? WIN_POINTS[winner] : 0;
    const total = Object.entries(feats).reduce((sum, [type, count]) => sum + FEATS[type].points * count, win);
    return [id, { total, win, feats }];
  }));
}

export function pointReasons({ win, feats }) {
  const reasons = Object.entries(feats || {}).filter(([type]) => FEATS[type])
    .map(([type, count]) => `${FEATS[type].label}${count > 1 ? ` ×${count}` : ''} +${FEATS[type].points * count}`);
  return win ? [`Kazandı +${win}`, ...reasons] : reasons;
}

// Eşit puanda daha çok maç kazanan öne geçer; o da eşitse sıra numarası paylaşılır.
export function standings(scores) {
  const rows = Object.entries(scores || {}).map(([id, s]) => ({ id, name: s.name, total: s.total || 0, wins: s.wins || 0 }))
    .sort((a, b) => b.total - a.total || b.wins - a.wins || a.name.localeCompare(b.name, 'tr'));
  rows.forEach((row, i) => {
    const prev = rows[i - 1];
    row.rank = prev && prev.total === row.total && prev.wins === row.wins ? prev.rank : i + 1;
  });
  return rows;
}
