// Oyun motoru: yalnızca kurucunun cihazında çalışır. Rolleri dağıtır, hamleleri çözer, evreleri ilerletir.
//
// Oda: { code, hostId, hostPub, createdAt, roleConfig,
//        players: { [uid]: { name, pub, photoV, alive, status, role? } },   role yalnızca elenince/oyun bitince açılır
//        state:   { phase: lobby | night | day | vote | day_end | ended, round, matchId, ... },
//        private: { [uid]: şifreli profil },  vault: kurucunun kendine şifrelediği bütün roller,
//        scores:  { [uid]: { name, total, wins } },   oda açık kaldıkça maçtan maça birikir
//        skips:   { r1: { [uid]: true } },   tartışmayı geçmek isteyenler
//        actions / votes: { r1: { [uid]: şifreli hamle } } }
import { ROLES, WINNERS, MIN_PLAYERS } from '../config.js';
import { state, uid } from '../state.js';
import { sharedKey, seal, unseal, randomBase64, myPublicKey } from '../services/crypto.js';
import { getRoom, commit } from '../services/roomSync.js';
import { readNode, writeNode } from '../services/roomStore.js';
import { deletePhotos } from '../services/photos.js';
import { playersArray, roundKey, getRoleDist, shuffledDeck } from './rules.js';
import { addFeats, matchPoints } from './score.js';
import { resolveNight, resolveVotes, teamOf } from './resolve.js';

const PROFILE_SIZE = 1536;
const VAULT_SIZE = 4096;
// TV her sabah olayını tek tek gösterdiği için tartışma süresine eklenir
const EVENT_SCENE_MS = 3600;
const RETRY_MS = 1000;
const ROOM_TTL_MS = 3 * 60 * 60 * 1000;

const LOBBY_SUMMARY = { phaseLabel: 'LOBİ', headline: 'OYUNCULAR BEKLENİYOR', detail: 'Kodla odaya katıl.' };

export const isHost = (room = getRoom()) => Boolean(room) && room.hostId === uid;

// Oyuncunun bu evrede beklenip beklenmediği. Gece herkes onay verir ki rolü olanlar belli olmasın.
export const nightWaiting = (room) => playersArray(room).filter(p => p.alive);
export const skipWaiting = nightWaiting;
export const voteWaiting = nightWaiting;
export const submissions = (room, kind) => (room[kind] && room[kind][roundKey(room.state.round)]) || {};

export async function createRoom(code) {
  const existing = await readNode(code);
  if (existing && existing.hostId !== uid && Date.now() - (existing.createdAt || 0) < ROOM_TTL_MS) return false;
  await writeNode(code, {
    code,
    hostId: uid,
    hostPub: await myPublicKey(),
    createdAt: Date.now(),
    roleConfig: { ...state.customRoles },
    discussMinutes: state.discussMinutes,
    state: { phase: 'lobby', round: 1, summary: LOBBY_SUMMARY }
  });
  return true;
}

export async function closeRoom(code) {
  await writeNode(code, null);
  await deletePhotos(code);
}

export const resetScores = () => commit({ scores: null });

export const kickPlayer = (id) => commit({ [`players/${id}`]: null });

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

const nightState = (round, matchId) => ({
  phase: 'night',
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
  if (list.length < MIN_PLAYERS) return true;

  const deck = shuffledDeck(getRoleDist(list.length, room.roleConfig));
  const secrets = { matchId: randomBase64(9), teamKey: randomBase64(32), profiles: {} };
  const changes = { ...CLEAR_MOVES, state: nightState(1, secrets.matchId) };
  list.forEach((p, i) => {
    secrets.profiles[p.id] = { role: deck[i], used: false, last: null, notes: [] };
    Object.assign(changes, { [`players/${p.id}/alive`]: true, [`players/${p.id}/status`]: 'ONLINE', [`players/${p.id}/role`]: null });
  });
  return commit({ ...changes, ...await sealSecrets(room, secrets) });
}

export async function nextNight() {
  const { state: st } = getRoom();
  if (!isHost() || st.phase !== 'day_end') return true;
  return commit({ ...CLEAR_MOVES, state: nightState(st.round + 1, st.matchId) });
}

export async function newMatch() {
  const room = getRoom();
  if (!isHost(room) || room.state.phase !== 'ended') return true;
  const changes = { ...CLEAR_MOVES, private: null, vault: null, state: { phase: 'lobby', round: 1, summary: { ...LOBBY_SUMMARY, headline: 'YENİ LOBİ' } } };
  playersArray(room).forEach(p => {
    Object.assign(changes, { [`players/${p.id}/alive`]: true, [`players/${p.id}/status`]: 'ONLINE', [`players/${p.id}/role`]: null });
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
    changes[`players/${p.id}/role`] = !p.alive || result.winner ? p.role : null;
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
  const secrets = await openSecrets(room);
  if (!secrets) return;
  const { round, matchId } = room.state;
  const result = resolveNight(playersArray(room), secrets.profiles, await openSubmissions(room, 'actions'), round);
  const { winner, good, text, events } = result;
  const { changes, ending } = await resultChanges(room, secrets, result);
  const discussMs = (room.discussMinutes || 3) * 60000 + events.length * EVENT_SCENE_MS;
  return commit({
    ...changes,
    state: {
      phase: winner ? 'ended' : 'day',
      round,
      matchId,
      morningText: text,
      morningGood: good,
      events,
      ...(winner ? {} : { discussMs, endsAt: Date.now() + discussMs }),
      ...ending,
      summary: {
        phaseLabel: winner ? 'OYUN BİTTİ' : `TARTIŞMA • GÜN ${round}`,
        headline: winner || (good ? '☀️ SABAH OLDU — KİMSE ÖLMEDİ!' : '🚨 SABAH RAPORU — SABOTAGE!'),
        detail: text,
        good: winner ? winner === WINNERS.VILLAGE : good
      }
    }
  });
}

function startVote({ state: { discussMs: _ms, endsAt: _end, events: _events, ...st } }) {
  return commit({
    state: { ...st, phase: 'vote', summary: { ...st.summary, phaseLabel: `OYLAMA • GÜN ${st.round}`, headline: '🗳️ OYLAMA BAŞLADI' } }
  });
}

function voteHeadline({ victim, tied }) {
  if (victim) return `${victim.name} köyden atıldı!`;
  if (tied) return 'Oylar eşit, kimse atılmadı';
  return 'Pas geçildi, kimse atılmadı';
}

async function finishVotes(room) {
  const secrets = await openSecrets(room);
  if (!secrets) return;
  const { round, matchId, morningText } = room.state;
  const result = resolveVotes(playersArray(room), secrets.profiles, await openSubmissions(room, 'votes'));
  const { winner, victim, tallies, passVotes } = result;
  const roleLabel = victim && ROLES[victim.role].label;
  const { changes, ending } = await resultChanges(room, secrets, result);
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
        detail: victim ? `${victim.name}: ${roleLabel}` : morningText,
        good: winner ? winner === WINNERS.VILLAGE : !victim || Boolean(ROLES[victim.role].isBad),
        showVotes: true,
        tallies,
        passVotes,
        ejected: victim ? { id: victim.id, name: victim.name, photoV: victim.photoV || 0, role: roleLabel } : null
      }
    }
  });
}

let busy = false;
let again = false;
let forced = '';
const phaseKey = ({ matchId, phase, round }) => `${matchId}_${phase}_${round}`;

// Herkes hamlesini yaptıysa, tartışma süresi dolduysa veya kurucu zorladıysa evreyi ilerletir. Aynı anda tek bir çözümleme çalışır.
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
      const force = forced === phaseKey(room.state);
      const everyone = (players, kind) => players.every(p => submissions(room, kind)[p.id]);
      if (phase === 'night' && (force || everyone(nightWaiting(room), 'actions'))) sent = await finishNight(room);
      else if (phase === 'day' && (force || Date.now() >= endsAt || everyone(skipWaiting(room), 'skips'))) sent = await startVote(room);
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
