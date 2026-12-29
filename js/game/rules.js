// Saf oyun kuralları: DOM'a, ağa ve cihaz durumuna dokunmaz.

export function playersArray(room) {
  if (!room || !room.players) return [];
  return Object.entries(room.players).map(([id, p]) => ({ id, ...p }));
}

export const currentRound = (room) => (room && room.state && room.state.round) || 1;
export const nightActions = (room, round) => (room.nights && room.nights[round] && room.nights[round].actions) || {};
export const dayVotes = (room, round) => (room.votes && room.votes[round]) || {};

// Gece hamlesi beklenen oyuncular (mühendisin hamlesi beklenmez).
export const nightActors = (list) => list.filter(p => p.alive && p.role !== 'ENGINEER');

// İstenen rol sayılarını oyuncu sayısına sığacak şekilde sınırlar.
export function getRoleDist(n, cfg) {
  const hackers = Math.min(Math.max(1, cfg.hackers || 1), Math.max(1, n - 1));
  const maxSpecial = Math.max(0, n - hackers);
  const antivirus = Math.min(Math.max(0, cfg.antivirus || 0), maxSpecial);
  const analyst = Math.min(Math.max(0, cfg.analyst || 0), Math.max(0, maxSpecial - antivirus));
  const engineers = Math.max(0, n - hackers - antivirus - analyst);
  return { hackers, antivirus, analyst, engineers };
}

export function shuffledDeck(d) {
  const deck = [
    ...Array(d.hackers).fill('HACKER'),
    ...Array(d.antivirus).fill('ANTIVIRUS'),
    ...Array(d.analyst).fill('ANALYST'),
    ...Array(d.engineers).fill('ENGINEER')
  ];
  // Fisher-Yates karıştırma
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function checkWin(list) {
  const bad = list.filter(p => p.alive && p.role === 'HACKER').length;
  const good = list.filter(p => p.alive && p.role !== 'HACKER').length;
  if (bad === 0) return 'CREWMATE KAZANDILAR!';
  if (bad >= good) return 'IMPOSTOR KAZANDILAR!';
  return null;
}

// Eşitlikte veya pas oyları en yüksek oya ulaştığında eliminatedId null olur.
export function tallyVotes(votes) {
  const tallies = {};
  let passVotes = 0;
  Object.values(votes).forEach(v => {
    if (!v || v.targetId === 'PASS') passVotes += 1;
    else tallies[v.targetId] = (tallies[v.targetId] || 0) + 1;
  });
  const maxVotes = Math.max(0, ...Object.values(tallies));
  const topIds = Object.keys(tallies).filter(id => tallies[id] === maxVotes);
  const tied = topIds.length > 1;
  const eliminatedId = topIds.length === 1 && maxVotes > passVotes ? topIds[0] : null;
  return { tallies, passVotes, maxVotes, tied, eliminatedId };
}
