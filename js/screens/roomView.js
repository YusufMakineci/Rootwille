// Odanın evresine göre doğru ekranı çizer.
import { state } from '../state.js';
import { currentRound, playersArray } from '../game/rules.js';
import { playRoomEffects } from '../ui/effects.js';
import { updateTopbar } from '../ui/router.js';
import { renderBoard } from './board.js';
import { renderLobby } from './lobby.js';
import { renderNight } from './night.js';
import { renderDay } from './day.js';
import { renderDayEnd } from './dayEnd.js';

const PHASE_VIEWS = {
  lobby: renderLobby,
  night: renderNight,
  day: renderDay,
  day_end: renderDayEnd,
  ended: renderDayEnd
};

export function renderRoom(room) {
  updateTopbar();
  const st = room.state || { phase: 'lobby', round: 1 };
  const round = currentRound(room);
  playRoomEffects(st, round);

  const view = state.roleMode === 'board' ? renderBoard : PHASE_VIEWS[st.phase];
  if (view) view(room, { st, round, list: playersArray(room) });
}
