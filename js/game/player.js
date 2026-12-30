// Oyuncunun kendi gizli profili ve kurucuya gönderdiği şifreli hamleler.
import { uid } from '../state.js';
import { sharedKey, importTeamKey, seal, fakeSeal, peek } from '../services/crypto.js';
import { getRoom, commit, render } from '../services/roomSync.js';
import { roundKey } from './rules.js';

const MOVE_SIZE = 256;
const TEAM_SIZE = 64;

// undefined: çözülüyor, null: bu cihazın anahtarıyla açılamadı.
export function myProfile(room) {
  const sealed = room.private && room.private[uid];
  if (!sealed) return null;
  const profile = peek(sealed, () => sharedKey(room.hostPub), render);
  if (!profile) return profile;
  return profile.matchId === room.state.matchId ? { ...profile, id: uid } : null;
}

// Virüs takımındaki birinin bu geceki seçimi (yalnızca takım anahtarı olan görebilir).
export function teammateTarget(profile, action) {
  const move = action && peek(action.team, () => importTeamKey(profile.teamKey), render);
  return move ? move.target : null;
}

export async function submitAction(profile, target) {
  const { hostPub, state: { round, matchId } } = getRoom();
  // Takımda olmayanlar da aynı boyda sahte veri gönderir; aksi halde virüsler belli olurdu
  const [host, team] = await Promise.all([
    seal(await sharedKey(hostPub), { kind: 'actions', matchId, round, target }, MOVE_SIZE),
    profile.teamKey ? seal(await importTeamKey(profile.teamKey), { target }, TEAM_SIZE) : fakeSeal(TEAM_SIZE)
  ]);
  return commit({ [`actions/${roundKey(round)}/${uid}`]: { host, team } });
}

// Tartışmayı geçme isteği gizli değildir; basan kişi fikrini değiştirebilir.
export const submitSkip = (skip) => commit({ [`skips/${roundKey(getRoom().state.round)}/${uid}`]: skip || null });

export async function submitVote(target) {
  const { hostPub, state: { round, matchId } } = getRoom();
  const sealed = await seal(await sharedKey(hostPub), { kind: 'votes', matchId, round, target }, MOVE_SIZE);
  return commit({ [`votes/${roundKey(round)}/${uid}`]: sealed });
}
