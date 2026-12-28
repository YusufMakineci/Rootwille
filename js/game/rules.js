// Saf oyun kuralları: DOM'a ve paylaşılan state'e dokunmaz.

// İstenen rol sayılarını oyuncu sayısına sığacak şekilde sınırlar.
export function getDist(n, customRoles) {
  const hackers = Math.min(Math.max(1, customRoles.hackers), Math.max(1, n - 1));
  const maxSpecial = Math.max(0, n - hackers);
  const antivirus = Math.min(Math.max(0, customRoles.antivirus), maxSpecial);
  const analyst = Math.min(Math.max(0, customRoles.analyst), Math.max(0, maxSpecial - antivirus));
  const engineers = Math.max(0, n - hackers - antivirus - analyst);
  return { hackers, antivirus, analyst, engineers };
}

export function dealPlayers(names, customRoles) {
  const d = getDist(names.length, customRoles);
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
  return names.map((name, i) => ({ id: i, name, role: deck[i], alive: true, status: 'ONLINE', photo: '' }));
}

export function checkWin(players) {
  const bad = players.filter(p => p.alive && p.role === 'HACKER').length;
  const good = players.filter(p => p.alive && p.role !== 'HACKER').length;
  if (bad === 0) return 'CREWMATE KAZANDILAR!';
  if (bad >= good) return 'IMPOSTOR KAZANDILAR!';
  return null;
}

// Eşitlikte veya pas oyları en yüksek oya ulaştığında kimse atılmaz.
export function resolveVotes(tallies, passVotes) {
  const maxVotes = Math.max(0, ...Object.values(tallies));
  const topIds = Object.keys(tallies).filter(id => maxVotes > 0 && tallies[id] === maxVotes).map(Number);

  if (topIds.length > 1) {
    return { eliminatedId: null, headline: `OY EŞİTLİĞİ (${maxVotes} - ${maxVotes}) — PAS GEÇİLDİ!` };
  }
  if (topIds.length === 1 && maxVotes > passVotes) {
    return { eliminatedId: topIds[0], headline: null };
  }
  return { eliminatedId: null, headline: `PAS GEÇİLDİ (${passVotes} Pas Oyu)` };
}
