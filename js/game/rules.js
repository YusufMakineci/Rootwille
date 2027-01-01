// Saf oyun kuralları: DOM'a, ağa ve cihaz durumuna dokunmaz.
import { ROLES, WINNERS, DURATIONS } from '../config.js';

export function playersArray(room) {
  if (!room || !room.players) return [];
  return Object.entries(room.players).map(([id, p]) => ({ ...p, id }));
}

export const roundKey = (round) => 'r' + round;

// Kurucunun lobide seçtiği evre süresi (saniye).
export const durationOf = (room, phase) => (room && room.durations && room.durations[phase]) || DURATIONS[phase].start;

// Dağıtım önceliği: yer kalmazsa sondakiler eksik kalır, artan herkes köylü olur.
export const SPECIAL_ROLES = ['HACKER', 'DDOS', 'ANTIVIRUS', 'ANALYST', 'JESTER', 'VIGILANTE', 'TROJAN', 'BACKUP'];

// Oyuncu sayısına göre önerilen dağılım.
export function recommendedRoles(n) {
  const d = { HACKER: 1, DDOS: 0, ANTIVIRUS: 1, ANALYST: 1, JESTER: 0, VIGILANTE: 0, TROJAN: 0, BACKUP: 0 };
  if (n >= 6) d.TROJAN = 1;
  if (n >= 7) { d.HACKER = 2; d.VIGILANTE = 1; }
  if (n >= 8) d.JESTER = 1;
  if (n >= 9) d.BACKUP = 1;
  if (n >= 10) d.DDOS = 1;
  if (n >= 13) { d.HACKER = 3; d.VIGILANTE = 2; }
  if (n >= 15) d.TROJAN = 2;
  if (n >= 18) d.HACKER = Math.floor(n / 4) - 1;
  return d;
}

export function getRoleDist(n, cfg) {
  const want = cfg.auto ? recommendedRoles(n) : cfg;
  const dist = {};
  let left = n;
  SPECIAL_ROLES.forEach(role => {
    // En az bir virüs olur ve en az bir kişi virüs takımı dışında kalır
    const min = role === 'HACKER' ? 1 : 0;
    const max = ROLES[role].isBad ? Math.max(min, left - 1) : left;
    dist[role] = Math.min(Math.max(min, want[role] || 0), max);
    left -= dist[role];
  });
  dist.ENGINEER = left;
  return dist;
}

// Bundan fazla virüsle oyun baştan ya da ilk ölümde biterdi.
export const maxBadCount = (n) => Math.ceil((n - 1) / 2) - 1;
export const badCount = (dist) => Object.keys(dist).reduce((sum, role) => sum + (ROLES[role].isBad ? dist[role] : 0), 0);

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export const shuffledDeck = (dist) =>
  shuffle(Object.entries(dist).flatMap(([role, count]) => Array(count).fill(role)));

// me: oyuncunun gizli profili { id, role, used, last, team }. Hem ekran hem kurucu motoru kullanır.
export function legalTargets(me, list) {
  const alive = list.filter(p => p.alive);
  const team = me.team || [];
  switch (me.role) {
    case 'HACKER': return alive.filter(p => !team.includes(p.id));
    case 'DDOS': return alive.filter(p => !team.includes(p.id) && p.id !== me.last);
    case 'ANTIVIRUS': return alive.filter(p => p.id !== me.last);
    case 'ANALYST': return alive.filter(p => p.id !== me.id);
    case 'VIGILANTE': return me.used ? [] : alive.filter(p => p.id !== me.id);
    case 'BACKUP': return me.used ? [] : list.filter(p => !p.alive && !p.left);
    default: return [];
  }
}

// list öğelerinde role bulunmalıdır. Soytarı burada virüs olmayanlardan sayılır.
export function checkWin(list) {
  const alive = list.filter(p => p.alive);
  const bad = alive.filter(p => ROLES[p.role].isBad).length;
  if (bad === 0) return WINNERS.VILLAGE;
  if (bad >= alive.length - bad) return WINNERS.VIRUS;
  return null;
}

// Ölmüş olsalar da kazanan takımın bütün üyeleri. Soytarı köylülerle, oyundan ayrılan da takımıyla kazanmaz.
export function winnerIds(list, winner, ejectedId) {
  if (winner === WINNERS.JESTER) return [ejectedId];
  const bad = winner === WINNERS.VIRUS;
  return list.filter(p => !p.left && (bad ? ROLES[p.role].isBad : !ROLES[p.role].isBad && p.role !== 'JESTER')).map(p => p.id);
}

function countVotes(ids) {
  const tallies = {};
  ids.forEach(id => { tallies[id] = (tallies[id] || 0) + 1; });
  const maxVotes = Math.max(0, ...Object.values(tallies));
  const topIds = Object.keys(tallies).filter(id => tallies[id] === maxVotes);
  return { tallies, maxVotes, topIds };
}

// Virüslerin ortak hedefi: en çok seçilen kişi, eşitlikte aralarından rastgele biri.
export function pickHackerTarget(targetIds) {
  const { topIds } = countVotes(targetIds);
  return topIds.length ? topIds[Math.floor(Math.random() * topIds.length)] : null;
}

// Atılmak için hayattakilerin en az yarısının oyu gerekir.
export const votesNeeded = (aliveCount) => Math.ceil(aliveCount / 2);

// targets: hayattaki herkesin oyu; oy göndermeyen 'PASS' sayılır. Yeterli oy çıkmazsa ya da eşitlikte kimse atılmaz.
export function tallyVotes(targets) {
  const { tallies, maxVotes, topIds } = countVotes(targets.filter(t => t !== 'PASS'));
  const passVotes = targets.filter(t => t === 'PASS').length;
  const needed = votesNeeded(targets.length);
  const tied = topIds.length > 1;
  const eliminatedId = topIds.length === 1 && maxVotes >= needed ? topIds[0] : null;
  return { tallies, passVotes, maxVotes, needed, tied, eliminatedId };
}
