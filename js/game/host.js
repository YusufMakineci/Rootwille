// Oyun motoru: yalnızca kurucunun cihazında çalışır. Rolleri dağıtır, hamleleri çözer, evreleri ilerletir.
//
// Oda: { code, hostId, hostPub, createdAt, roleConfig,
//        players: { [uid]: { name, pub, photoV, av, alive, status, bad?, role?, left?, away? } },   bad: elenenin virüs takımından olup olmadığı, role yalnızca oyun bitince açılır,
//                 av: fotoğrafı olmayanın avatar numarası, left: kurucu oyundan çıkardı, away: Çıkış'a bastı ama geri dönebilir
//        durations: { night, day, vote },   kurucunun seçtiği süreler (saniye)
//        matchRoles: { rol: adet },   maç başında herkese gösterilen dağılım
//        state:   { phase: lobby | night | day | vote | day_end | ended, round, matchId, phaseMs, endsAt, ... },
//        private: { [uid]: şifreli profil },  vault: kurucunun kendine şifrelediği bütün roller,
//        scores:  { [uid]: { name, total, wins } },   oda açık kaldıkça maçtan maça birikir
//        skips:   { r1: { [uid]: true } },   tartışmayı geçmek isteyenler
//        actions / votes: { r1: { [uid]: şifreli hamle } } }
import { ROLES, WINNERS, WIN_REASONS, MIN_PLAYERS, DURATIONS, FIRST_NIGHT_EXTRA, TIME_STEP, teamReveal } from '../config.js';
import { AVATARS } from '../avatars.js';
import { uid } from '../state.js';
import { sharedKey, seal, unseal, randomBase64, myPublicKey } from '../services/crypto.js';
import { getRoom, commit } from '../services/roomSync.js';
import { readNode, writeNode } from '../services/roomStore.js';
import { deletePhoto, deletePhotos } from '../services/photos.js';
import { playersArray, roundKey, durationOf, getRoleDist, shuffledDeck, maxBadCount, badCount, recommendedRoles } from './rules.js';
import { addFeats, matchPoints } from './score.js';
import { resolveNight, resolveVotes, resolveLeave, teamOf } from './resolve.js';

const PROFILE_SIZE = 1536;
const VAULT_SIZE = 4096;
// TV her sabah olayını tek tek gösterdiği için tartışma süresine eklenir
const EVENT_SCENE_MS = 3600;
const RETRY_MS = 1000;
// Kısaltılan süre birden bitmesin diye kalan en az süre
const MIN_LEFT_MS = 5000;
const ROOM_TTL_MS = 12 * 60 * 60 * 1000;
const MY_ROOMS_KEY = 'rootville_host_rooms';

const LOBBY_SUMMARY = { phaseLabel: 'LOBİ', headline: 'OYUNCULAR BEKLENİYOR', detail: 'Kodla odaya katıl.' };

export const IN_MATCH = ['night', 'day', 'vote', 'day_end'];
const phaseKey = ({ matchId, phase, round }) => `${matchId}_${phase}_${round}`;

export const isHost = (room = getRoom()) => Boolean(room) && room.hostId === uid;

// Oyuncunun bu evrede beklenip beklenmediği. Gece herkes onay verir ki rolü olanlar belli olmasın.
// Çıkış yapan oyuncu oyunda kalır ama dönene kadar beklenmez.
export const nightWaiting = (room) => playersArray(room).filter(p => p.alive && !p.away);
export const skipWaiting = nightWaiting;
export const voteWaiting = nightWaiting;
export const submissions = (room, kind) => (room[kind] && room[kind][roundKey(room.state.round)]) || {};

const myRooms = () => {
  try { return JSON.parse(localStorage.getItem(MY_ROOMS_KEY)) || []; } catch (_e) { return []; }
};
const saveMyRooms = (rooms) => localStorage.setItem(MY_ROOMS_KEY, JSON.stringify(rooms));

// Bu kodla açık oda varsa 'me' ya da 'other', yoksa null.
export async function roomOwner(code) {
  const room = await readNode(code);
  if (!room || !room.state || Date.now() - (room.createdAt || 0) >= ROOM_TTL_MS) return null;
  return room.hostId === uid ? 'me' : 'other';
}

// Çıkış'a basılmadan kapatılan eski odaları ve fotoğraflarını siler.
export async function cleanOldRooms() {
  for (const { code, at } of myRooms().filter(room => Date.now() - room.at >= ROOM_TTL_MS)) {
    const room = await readNode(code);
    if (!room || room.hostId === uid) await closeRoom(code);
    else saveMyRooms(myRooms().filter(r => r.code !== code));
  }
}

export async function createRoom(code) {
  if (await roomOwner(code)) return false;
  await deletePhotos(code); // eski bir odadan kalmış olabilir
  await writeNode(code, {
    code,
    hostId: uid,
    hostPub: await myPublicKey(),
    createdAt: Date.now(),
    roleConfig: { auto: true },
    durations: Object.fromEntries(Object.entries(DURATIONS).map(([phase, d]) => [phase, d.start])),
    state: { phase: 'lobby', round: 1, summary: LOBBY_SUMMARY }
  });
  saveMyRooms([...myRooms().filter(room => room.code !== code), { code, at: Date.now() }]);
  return true;
}

export async function closeRoom(code) {
  await writeNode(code, null);
  await deletePhotos(code);
  saveMyRooms(myRooms().filter(room => room.code !== code));
}

export const resetScores = () => commit({ scores: null });

// Lobide oyuncuyu siler. Maçta yalnızca ayrıldığını işaretler; elenmesini runHost çözer.
export const kicked = new Set(); // kurucunun kendisinin çıkardıkları; "çıkış yaptı" bildirimi verilmez
export async function kickPlayer(id) {
  kicked.add(id);
  if (getRoom().state.phase !== 'lobby') return commit({ [`players/${id}/left`]: true });
  deletePhoto(getRoom().code, id).catch(() => {});
  return commit({ [`players/${id}`]: null });
}

export function changeDuration(phase, direction) {
  const { min, max, step } = DURATIONS[phase];
  const seconds = Math.min(max, Math.max(min, durationOf(getRoom(), phase) + direction * step));
  return commit({ [`durations/${phase}`]: seconds });
}

// Süren evreyi uzatır (1) ya da kısaltır (-1). Diğer cihazların sayacı da aynı farkla ilerler.
export async function adjustTime(direction) {
  const { endsAt, phaseMs } = getRoom().state;
  if (!isHost() || !endsAt) return true;
  const next = Math.max(endsAt + direction * TIME_STEP * 1000, Date.now() + MIN_LEFT_MS);
  // Zaten 5 saniyeden az kaldıysa kısaltma düğmesi süreyi uzatmaz
  if (direction < 0 && next >= endsAt) return true;
  return commit({ 'state/endsAt': next, 'state/phaseMs': Math.max(MIN_LEFT_MS, phaseMs + next - endsAt) });
}

// Elle ayar, o anki kişi sayısı için önerilen dağılımdan başlar.
export function toggleAutoRoles() {
  const { roleConfig } = getRoom();
  const n = Math.max(MIN_PLAYERS, playersArray(getRoom()).length);
  return commit({ roleConfig: roleConfig.auto ? { auto: false, ...recommendedRoles(n) } : { auto: true } });
}

export function changeRoleCount(role, delta) {
  const count = Math.max(role === 'HACKER' ? 1 : 0, (getRoom().roleConfig[role] || 0) + delta);
  return commit({ [`roleConfig/${role}`]: count });
}

// Oyunun başlamasına engel olan durum; yoksa boş metin.
export function startProblem(room) {
  const n = playersArray(room).length;
  if (n < MIN_PLAYERS) return `Başlamak için en az ${MIN_PLAYERS} oyuncu gerekiyor.`;
  const away = playersArray(room).filter(p => p.away).map(p => p.name);
  if (away.length) return `Çıkış yapan var: ${away.join(', ')}. Dönmesini bekle ya da listeden çıkar.`;
  const max = maxBadCount(n);
  return badCount(getRoleDist(n, room.roleConfig)) > max ? `${n} kişide virüs takımı (Virüs + DDoS) en fazla ${max} kişi olabilir.` : '';
}

// Gizli bilgileri şifreler. Kimin değiştiği anlaşılmasın diye herkesin zarfı her seferinde yenilenir.
async function sealSecrets(room, secrets) {
  const team = teamOf(secrets.profiles);
  const changes = { vault: await seal(await sharedKey(room.hostPub), secrets, VAULT_SIZE) };
  await Promise.all(Object.entries(secrets.profiles).map(async ([id, profile]) => {
    if (!room.players[id]) return;
    const envelope = { ...profile, matchId: secrets.matchId };
    if (ROLES[profile.role].isBad) Object.assign(envelope, { team, teamKey: secrets.teamKey });
    changes[`private/${id}`] = await seal(await sharedKey(room.players[id].pub), envelope, PROFILE_SIZE);
  }));
  return changes;
}

async function openSecrets(room) {
  const secrets = room.vault && await unseal(await sharedKey(room.hostPub), room.vault);
  return secrets && secrets.matchId === room.state.matchId ? secrets : null;
}

const CLEAR_MOVES = { actions: null, skips: null, votes: null };

// Evrenin süresi. Cihaz saatleri farklı olabildiği için hem süre hem bitiş anı yazılır.
const timed = (ms) => ({ phaseMs: ms, endsAt: Date.now() + ms });

const nightState = (room, round, matchId) => ({
  phase: 'night',
  ...timed((durationOf(room, 'night') + (round === 1 ? FIRST_NIGHT_EXTRA : 0)) * 1000),
  round,
  matchId,
  summary: {
    phaseLabel: `GECE ${round}`,
    headline: `🌙 GECE ${round} BAŞLADI`,
    detail: 'Herkes kendi telefonundan gizli hamlesini yapıyor.',
    good: true
  }
});

export async function startMatch() {
  const room = getRoom();
  if (!isHost(room) || room.state.phase !== 'lobby') return true;
  const list = playersArray(room);
  if (startProblem(room)) return true;

  const dist = getRoleDist(list.length, room.roleConfig);
  const deck = shuffledDeck(dist);
  const secrets = { matchId: randomBase64(9), teamKey: randomBase64(32), profiles: {} };
  const changes = { ...CLEAR_MOVES, matchRoles: dist, state: nightState(room, 1, secrets.matchId) };
  list.forEach((p, i) => {
    secrets.profiles[p.id] = { role: deck[i], used: false, last: null, notes: [] };
    Object.assign(changes, { [`players/${p.id}/alive`]: true, [`players/${p.id}/status`]: 'ONLINE', [`players/${p.id}/bad`]: null, [`players/${p.id}/role`]: null });
  });
  return commit({ ...changes, ...await sealSecrets(room, secrets) });
}

export async function nextNight() {
  const room = getRoom();
  const { state: st } = room;
  if (!isHost() || st.phase !== 'day_end') return true;
  return commit({ ...CLEAR_MOVES, state: nightState(room, st.round + 1, st.matchId) });
}

export async function newMatch() {
  const room = getRoom();
  return !isHost(room) || room.state.phase !== 'ended' ? true : backToLobby(room);
}

// Süren maçı puan yazmadan bitirir; herkes odada kalır.
export async function cancelMatch() {
  const room = getRoom();
  return !isHost(room) || !IN_MATCH.includes(room.state.phase) ? true : backToLobby(room);
}

function backToLobby(room) {
  const changes = { ...CLEAR_MOVES, private: null, vault: null, matchRoles: null, state: { phase: 'lobby', round: 1, summary: { ...LOBBY_SUMMARY, headline: 'YENİ LOBİ' } } };
  playersArray(room).forEach(p => {
    if (p.left) {
      changes[`players/${p.id}`] = null;
      deletePhoto(room.code, p.id).catch(() => {});
      return;
    }
    Object.assign(changes, { [`players/${p.id}/alive`]: true, [`players/${p.id}/status`]: 'ONLINE', [`players/${p.id}/bad`]: null, [`players/${p.id}/role`]: null });
  });
  return commit(changes);
}

// Gönderilen hamleleri açar. Başka maç veya tura ait olanlar yok sayılır.
async function openSubmissions(room, kind) {
  const result = {};
  await Promise.all(Object.entries(submissions(room, kind)).map(async ([id, sealed]) => {
    if (!room.players[id]) return;
    const text = kind === 'actions' ? sealed.host : sealed;
    const move = await unseal(await sharedKey(room.players[id].pub), text);
    if (move && move.kind === kind && move.matchId === room.state.matchId && move.round === room.state.round) result[id] = move.target;
  }));
  return result;
}

// Sonuçtaki oyuncuları, gizli profilleri ve maç bittiyse puanları odaya yazılacak hale getirir.
async function resultChanges(room, secrets, result) {
  const stats = addFeats(secrets.stats, result.feats);
  const changes = await sealSecrets(room, { ...secrets, profiles: result.profiles, stats });
  result.players.forEach(p => {
    changes[`players/${p.id}/alive`] = p.alive;
    changes[`players/${p.id}/status`] = p.status;
    changes[`players/${p.id}/bad`] = p.alive ? null : Boolean(ROLES[p.role].isBad);
    changes[`players/${p.id}/role`] = result.winner ? p.role : null;
  });
  if (!result.winner) return { changes, ending: {} };

  const points = matchPoints(result.players.map(p => p.id), stats, result.winner, result.winners);
  result.players.forEach(({ id, name }) => {
    const old = (room.scores && room.scores[id]) || { total: 0, wins: 0 };
    changes[`scores/${id}`] = { name, total: old.total + points[id].total, wins: old.wins + (points[id].win ? 1 : 0) };
  });
  const winners = Object.fromEntries(result.winners.map(id => [id, true]));
  return { changes, ending: { winner: result.winner, winners, points } };
}

async function finishNight(room) {
  const key = phaseKey(room.state);
  const secrets = await openSecrets(room);
  if (!secrets) return;
  const { round, matchId } = room.state;
  const result = resolveNight(playersArray(room), secrets.profiles, await openSubmissions(room, 'actions'), round);
  const { winner, good, text, events } = result;
  const { changes, ending } = await resultChanges(room, secrets, result);
  const dayMs = durationOf(room, 'day') * 1000 + events.length * EVENT_SCENE_MS;
  if (phaseKey(getRoom().state) !== key) return; // bu arada maç iptal edildi
  return commit({
    ...changes,
    state: {
      phase: winner ? 'ended' : 'day',
      round,
      matchId,
      morningText: text,
      morningGood: good,
      events,
      ...(winner ? {} : timed(dayMs)),
      ...ending,
      summary: {
        phaseLabel: winner ? 'OYUN BİTTİ' : `TARTIŞMA • GÜN ${round}`,
        headline: winner || (good ? '☀️ SABAH OLDU — KİMSE ÖLMEDİ!' : '🚨 SABAH RAPORU — SABOTAGE!'),
        detail: winner ? `${text} ${WIN_REASONS[winner]}` : text,
        good: winner ? winner === WINNERS.VILLAGE : good
      }
    }
  });
}

function startVote(room) {
  const { events: _events, ...st } = room.state;
  return commit({
    state: { ...st, ...timed(durationOf(room, 'vote') * 1000), phase: 'vote', summary: { ...st.summary, phaseLabel: `OYLAMA • GÜN ${st.round}`, headline: '🗳️ OYLAMA BAŞLADI' } }
  });
}

function voteHeadline({ victim, tied, maxVotes, needed }) {
  if (victim) return `${victim.name} uzaya fırlatıldı!`;
  if (!maxVotes) return 'HERKES PAS GEÇTİ, KİMSE ATILMADI';
  if (tied && maxVotes >= needed) return `OY EŞİTLİĞİ (${maxVotes} - ${maxVotes}), KİMSE ATILMADI`;
  return `YETERLİ OY ÇIKMADI (${maxVotes} / ${needed}), KİMSE ATILMADI`;
}

async function finishVotes(room) {
  const key = phaseKey(room.state);
  const secrets = await openSecrets(room);
  if (!secrets) return;
  const { round, matchId } = room.state;
  const result = resolveVotes(playersArray(room), secrets.profiles, await openSubmissions(room, 'votes'));
  const { winner, victim, tallies, passVotes, ballots } = result;
  const reveal = victim && teamReveal(ROLES[victim.role].isBad);
  const { changes, ending } = await resultChanges(room, secrets, result);
  if (phaseKey(getRoom().state) !== key) return; // bu arada maç iptal edildi
  return commit({
    ...changes,
    state: {
      phase: winner ? 'ended' : 'day_end',
      round,
      matchId,
      ...ending,
      summary: {
        phaseLabel: winner ? 'OYUN BİTTİ' : `GÜN ${round} BİTTİ • OYLAMA`,
        headline: winner || voteHeadline(result),
        detail: [victim && `${victim.name}: ${reveal}`, winner && WIN_REASONS[winner]].filter(Boolean).join('. '),
        good: winner ? winner === WINNERS.VILLAGE : !victim || Boolean(ROLES[victim.role].isBad),
        showVotes: true,
        tallies,
        passVotes,
        ballots,
        ejected: victim ? { id: victim.id, name: victim.name, photoV: victim.photoV || 0, av: victim.av ?? null, reveal } : null
      }
    }
  });
}

// Kurucunun çıkardığı oyuncuyu eler; evre sürer, yalnızca maçı bitiriyorsa sonuç yazılır.
async function finishLeave(room, { id, name }) {
  const secrets = await openSecrets(room);
  if (!secrets) return;
  const { round, matchId } = room.state;
  const result = resolveLeave(playersArray(room), secrets.profiles, id);
  const { winner } = result;
  const { changes, ending } = await resultChanges(room, secrets, result);
  if (getRoom().state.matchId !== matchId) return; // bu arada maç iptal edildi
  if (winner) {
    changes.state = {
      phase: 'ended',
      round,
      matchId,
      ...ending,
      summary: { phaseLabel: 'OYUN BİTTİ', headline: winner, detail: `${name} oyundan ayrıldı. ${WIN_REASONS[winner]}`, good: winner === WINNERS.VILLAGE }
    };
  }
  return commit(changes);
}


let busy = false;
let again = false;
let forced = '';

// Her oyuncuya odada başka kimsede olmayan bir avatar verir. Yalnızca kurucu dağıttığı için iki kişiye aynısı düşmez.
function avatarChanges(room) {
  const changes = {};
  const used = new Set();
  const waiting = playersArray(room).filter(({ av }) => {
    if (!Number.isInteger(av) || !AVATARS[av] || used.has(av)) return true;
    used.add(av);
    return false;
  });
  waiting.forEach(({ id }) => {
    const free = AVATARS.findIndex((_avatar, i) => !used.has(i));
    if (free < 0) return; // avatar sayısından kalabalık oda
    used.add(free);
    changes[`players/${id}/av`] = free;
  });
  return changes;
}

// Herkes hamlesini yaptıysa, evrenin süresi dolduysa veya kurucu zorladıysa evreyi ilerletir. Aynı anda tek bir çözümleme çalışır.
export async function runHost() {
  if (!isHost()) return;
  if (busy) {
    again = true;
    return;
  }
  busy = true;
  try {
    do {
      let sent = true;
      again = false;
      const room = getRoom();
      if (!room) break;
      const { phase, endsAt } = room.state;
      const force = forced === phaseKey(room.state) || Date.now() >= endsAt;
      const leaver = IN_MATCH.includes(phase) && playersArray(room).find(p => p.left && p.alive);
      const everyone = (players, kind) => players.length > 0 && players.every(p => submissions(room, kind)[p.id]);
      const avatars = avatarChanges(room);
      if (Object.keys(avatars).length) sent = await commit(avatars);
      else if (leaver) sent = await finishLeave(room, leaver);
      else if (phase === 'night' && (force || everyone(nightWaiting(room), 'actions'))) sent = await finishNight(room);
      else if (phase === 'day' && (force || everyone(skipWaiting(room), 'skips'))) sent = await startVote(room);
      else if (phase === 'vote' && (force || everyone(voteWaiting(room), 'votes'))) sent = await finishVotes(room);
      if (sent === false) await new Promise(resolve => setTimeout(resolve, RETRY_MS));
    } while (again);
  } finally {
    busy = false;
  }
}

export function forceResolve() {
  forced = phaseKey(getRoom().state);
  return runHost();
}
