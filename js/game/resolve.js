// Gece ve oylama sonuçları. Saf fonksiyonlar: girdiyi değiştirmez, yeni durumu döndürür.
//
// list:     [{ id, name, alive, status }]
// profiles: { [id]: { role, used, last, notes } }  (yalnızca kurucuda bulunan gizli bilgiler)
import { ROLES, WINNERS, teamReveal } from '../config.js';
import { legalTargets, checkWin, winnerIds, pickHackerTarget, tallyVotes } from './rules.js';

const MAX_NOTES = 4;

export const teamOf = (profiles) => Object.keys(profiles).filter(id => ROLES[profiles[id].role].isBad);

function begin(list, profiles) {
  const next = {};
  Object.entries(profiles).forEach(([id, p]) => { next[id] = { ...p, notes: [...(p.notes || [])] }; });
  const players = list.filter(p => next[p.id]).map(p => ({ ...p, role: next[p.id].role }));
  return { players, next, byId: Object.fromEntries(players.map(p => [p.id, p])) };
}

// Köy takımı: virüs takımı ve soytarı dışındaki herkes. Bireysel puanları yalnızca onlar toplar.
const isCrew = (role) => !ROLES[role].isBad && role !== 'JESTER';

const addNote = (profile, text) => { profile.notes = [...profile.notes, text].slice(-MAX_NOTES); };

// Son virüs de elenirse hayattaki DDoS saldırganı onun yerine geçer; yoksa takım gece saldıramazdı.
function promoteDdos(players, next) {
  if (players.some(p => p.alive && p.role === 'HACKER')) return;
  const heir = players.find(p => p.alive && p.role === 'DDOS');
  if (!heir) return;
  heir.role = 'HACKER';
  Object.assign(next[heir.id], { role: 'HACKER', last: null, promoted: true });
  addNote(next[heir.id], 'Son virüs elendi. Artık virüs sensin!');
}

// choices: { [id]: hedefId | null }. Kurala uymayan seçimler yok sayılır.
export function resolveNight(list, profiles, choices, round) {
  const { players, next, byId } = begin(list, profiles);
  const team = teamOf(profiles);
  const acts = [];
  players.filter(p => p.alive).forEach(p => {
    const me = { ...next[p.id], id: p.id, team };
    const targetId = choices[p.id];
    const target = targetId && legalTargets(me, players).some(t => t.id === targetId) ? targetId : null;
    next[p.id].last = target;
    if (target) acts.push({ id: p.id, role: p.role, target });
  });
  // DDoS yiyenin hamlesi yok sayılır: tek kullanımlık hakkı ve üst üste seçim kuralı da etkilenmez.
  // Kimin engellendiği herkese açıklanmaz, yalnızca hedefin gizli raporuna yazılır.
  const blocked = new Set(acts.filter(a => a.role === 'DDOS').map(a => a.target));
  blocked.forEach(id => {
    next[id].last = null;
    addNote(next[id], `Gece ${round}: DDoS saldırısına uğradın, hamlen çalışmadı!`);
  });
  const by = (role) => acts.filter(a => a.role === role && !blocked.has(a.id));
  const feats = [];
  const events = [];

  by('ANALYST').forEach(({ id, target }) => {
    if (ROLES[byId[target].role].isBad) feats.push({ id, type: 'scan', target });
    const bad = Boolean(ROLES[byId[target].role].looksBad) || byId[target].role === 'TROJAN';
    addNote(next[id], `Gece ${round}: ${byId[target].name} = ${bad ? 'VİRÜS GÖRÜNÜYOR ⚠️' : 'TEMİZ ✓'}`);
  });

  // Tek kullanımlık haklar, hedef korunmuş olsa da harcanır
  [...by('VIGILANTE'), ...by('BACKUP')].forEach(({ id }) => { next[id].used = true; });

  // Bütün hamleler aynı anda olur: o gece ölen birinin hamlesi de geçerlidir
  const attacks = by('VIGILANTE').map(a => ({ id: a.target, by: a.id, type: 'shot', status: 'VURULDU (Gece)', text: 'Gri Şapka tarafından vuruldu!' }));
  const hackerTarget = pickHackerTarget(by('HACKER').map(a => a.target));
  if (hackerTarget) attacks.unshift({ id: hackerTarget, type: 'hack', status: 'OFFLINE (Gece)', text: 'hacklendi ve sistemden düştü!' });

  const protectedIds = by('ANTIVIRUS').map(a => a.target);
  const lines = [];
  let deaths = 0;
  attacks.forEach(({ id, by: shooter, type, status, text }) => {
    const victim = byId[id];
    if (protectedIds.includes(id)) {
      // Kendini korumak puan getirmez
      if (isCrew(victim.role)) by('ANTIVIRUS').filter(a => a.target === id && a.id !== id).forEach(a => feats.push({ id: a.id, type: 'save' }));
      return;
    }
    if (type === 'shot' && ROLES[victim.role].isBad) feats.push({ id: shooter, type: 'shot' });
    if (!victim.alive) return;
    Object.assign(victim, { alive: false, status });
    deaths += 1;
    events.push({ type, id });
    lines.push(`${victim.name} ${text} ${teamReveal(ROLES[victim.role].isBad)}.`);
  });
  if (!deaths) {
    events.push({ type: attacks.length ? 'saved' : 'quiet' });
    lines.push(attacks.length ? 'Antivirüs saldırıyı engelledi — kimse ölmedi!' : 'Gece sakin geçti — kimse ölmedi!');
  }

  by('BACKUP').forEach(({ id, target }) => {
    if (byId[target].alive) return;
    Object.assign(byId[target], { alive: true, status: 'ONLINE' });
    if (isCrew(byId[target].role)) feats.push({ id, type: 'revive' });
    events.push({ type: 'revive', id: target });
    lines.push(`${byId[target].name} yedekten geri yüklendi!`);
  });

  promoteDdos(players, next);
  const winner = checkWin(players);
  return { players, profiles: next, feats, events, winner, winners: winner ? winnerIds(players, winner) : [], good: deaths === 0, text: lines.join(' ') };
}

// ballots: { [id]: hedefId | 'PASS' }. Ölü oyuncunun oyu sayılmaz, oy göndermeyen pas geçmiş sayılır.
export function resolveVotes(list, profiles, ballots) {
  const { players, next, byId } = begin(list, profiles);
  const votes = players.filter(p => p.alive).map(({ id }) => {
    const target = ballots[id];
    return { id, target: byId[target] && byId[target].alive && target !== id ? target : 'PASS' };
  });
  const tally = tallyVotes(votes.map(v => v.target));
  const feats = votes
    .filter(v => v.target !== 'PASS' && isCrew(byId[v.id].role) && ROLES[byId[v.target].role].isBad)
    .map(v => ({ id: v.id, type: 'vote' }));

  const victim = tally.eliminatedId ? byId[tally.eliminatedId] : null;
  let winner = null;
  if (victim) {
    Object.assign(victim, { alive: false, status: 'ATILDI (Oylama)' });
    if (victim.role === 'JESTER') winner = WINNERS.JESTER;
    else promoteDdos(players, next);
  }
  winner = winner || checkWin(players);
  return { ...tally, ballots: Object.fromEntries(votes.map(v => [v.id, v.target])), players, profiles: next, feats, victim, winner, winners: winner ? winnerIds(players, winner, victim && victim.id) : [] };
}

// Oyundan ayrılan kişi elenir. Oylamayla atılmadığı için Soytarı bu yolla kazanamaz.
export function resolveLeave(list, profiles, id) {
  const { players, next, byId } = begin(list, profiles);
  Object.assign(byId[id], { alive: false, status: 'AYRILDI' });
  promoteDdos(players, next);
  const winner = checkWin(players);
  return { players, profiles: next, feats: [], winner, winners: winner ? winnerIds(players, winner) : [] };
}
