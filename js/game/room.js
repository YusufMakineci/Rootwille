// Oda nesnesini oluşturan ve maçın evrelerini değiştiren fonksiyonlar (DOM ve ağ yok).
//
// Oda: { code, hostId, roleConfig, players: { [uid]: {name, alive, status, photo, role} },
//        nights: { [tur]: { actions: { [uid]: {targetId, at} } } },
//        votes: { [tur]: { [uid]: {targetId | 'PASS', at} } },
//        state: { phase: lobby | night | day | day_end | ended, round, winner, summary, ... } }
import { getRoleDist, shuffledDeck } from './rules.js';

export function createRoom(code, hostId, roleConfig, detail) {
  return {
    code,
    hostId,
    roleConfig: { ...roleConfig },
    players: {},
    state: { phase: 'lobby', round: 1, summary: { phaseLabel: 'LOBİ', headline: 'OYUNCULAR BEKLENİYOR', detail } },
    nights: {},
    votes: {}
  };
}

export function addPlayer(room, id, name, photo) {
  room.players = room.players || {};
  room.players[id] = { name, alive: true, status: 'ONLINE', photo: photo || '', role: 'ENGINEER' };
}

function reviveAll(room) {
  Object.values(room.players || {}).forEach(p => {
    p.alive = true;
    p.status = 'ONLINE';
  });
  room.nights = {};
  room.votes = {};
}

export function beginNight(room, round) {
  room.state = {
    phase: 'night',
    round,
    winner: null,
    summary: {
      phaseLabel: `GECE ${round}`,
      headline: `🌙 GECE ${round} BAŞLADI`,
      detail: 'Herkes kendi telefonundan aksiyonunu yapıyor.',
      good: true,
      showVotes: false
    }
  };
}

export function beginMatch(room, fallbackRoles) {
  const ids = Object.keys(room.players);
  const deck = shuffledDeck(getRoleDist(ids.length, room.roleConfig || fallbackRoles));
  ids.forEach((id, i) => { room.players[id].role = deck[i]; });
  reviveAll(room);
  beginNight(room, 1);
}

export function returnToLobby(room) {
  reviveAll(room);
  room.state = {
    phase: 'lobby',
    round: 1,
    winner: null,
    summary: { phaseLabel: 'LOBİ', headline: 'YENİ LOBİ', detail: 'Kurucu oyunu başlatabilir.' }
  };
}
