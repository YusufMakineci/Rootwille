// Gece ve oylama sonuçlarını hesaplar. Yalnızca kurucunun cihazı çözümler ve odaya yazar.
import { ROLES } from '../config.js';
import { state, uid } from '../state.js';
import { dbPut } from '../services/roomStore.js';
import { playersArray, nightActions, nightActors, dayVotes, checkWin, tallyVotes } from './rules.js';

export async function tryResolveNight(room) {
  if (!room || room.hostId !== uid) return;
  const st = room.state || {};
  if (st.phase !== 'night') return;
  const round = st.round || 1;
  if (st.resolvedNightRound === round) return;

  const actors = nightActors(playersArray(room));
  const actions = nightActions(room, round);
  const allDone = actors.every(a => actions[a.id] !== undefined);
  if (!allDone && !st.forceResolveNight) return;

  let hackerTarget = null;
  let protectedTarget = null;
  actors.forEach(a => {
    const act = actions[a.id];
    if (!act) return;
    if (a.role === 'HACKER') hackerTarget = act.targetId;
    if (a.role === 'ANTIVIRUS') protectedTarget = act.targetId;
  });

  let morningText = 'Antivirüs saldırıyı engelledi — kimse ölmedi!';
  let morningGood = true;
  const victim = hackerTarget && hackerTarget !== protectedTarget && room.players[hackerTarget];
  if (victim) {
    victim.alive = false;
    victim.status = 'OFFLINE (Gece)';
    morningText = `${victim.name} gece hacklendi ve sistemden düştü!`;
    morningGood = false;
  }

  const winner = checkWin(playersArray(room));
  room.state = {
    ...st,
    phase: winner ? 'ended' : 'day',
    resolvedNightRound: round,
    forceResolveNight: false,
    morningText,
    morningGood,
    winner,
    summary: {
      phaseLabel: winner ? 'OYUN BİTTİ' : `GÜNDÜZ • GÜN ${round}`,
      headline: winner || (morningGood ? '☀️ SABAH OLDU — KİMSE ÖLMEDİ!' : '🚨 SABAH RAPORU — SABOTAGE!'),
      detail: morningText,
      good: winner ? winner.includes('CREWMATE') : morningGood,
      showVotes: false,
      ejected: null
    }
  };
  await dbPut(state.roomCode, room);
}

export async function tryResolveVotes(room) {
  if (!room || room.hostId !== uid) return;
  const st = room.state || {};
  if (st.phase !== 'day') return;
  const round = st.round || 1;
  if (st.resolvedVoteRound === round) return;

  const votes = dayVotes(room, round);
  const allVoted = playersArray(room).filter(p => p.alive).every(p => votes[p.id] !== undefined);
  if (!allVoted && !st.forceResolveVote) return;

  const { tallies, passVotes, maxVotes, tied, eliminatedId } = tallyVotes(votes);
  let headline = tied
    ? `OY EŞİTLİĞİ (${maxVotes} - ${maxVotes}) — PAS!`
    : `PAS GEÇİLDİ (${passVotes} Pas Oyu)`;
  let good = true;
  let ejected = null;
  let detail = st.morningText || '';

  const victim = eliminatedId && room.players[eliminatedId];
  if (victim) {
    const roleLabel = ROLES[victim.role].label;
    victim.alive = false;
    victim.status = 'ATILDI (Oylama)';
    headline = `${victim.name} uzaya fırlatıldı!`;
    detail = `${roleLabel} idi`;
    good = victim.role === 'HACKER';
    ejected = { key: `${round}_${eliminatedId}`, name: victim.name, photo: victim.photo || '', role: roleLabel };
  }

  const winner = checkWin(playersArray(room));
  room.state = {
    ...st,
    phase: winner ? 'ended' : 'day_end',
    resolvedVoteRound: round,
    forceResolveVote: false,
    winner,
    summary: {
      phaseLabel: winner ? 'OYUN BİTTİ' : `GÜN ${round} BİTTİ • OYLAMA`,
      headline: winner || headline,
      detail,
      good: winner ? winner.includes('CREWMATE') : good,
      showVotes: true,
      tallies,
      passVotes,
      ejected
    }
  };
  await dbPut(state.roomCode, room);
}
