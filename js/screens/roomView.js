// Odanın evresine göre doğru ekranı çizer.
import { state, uid, resetSelections } from '../state.js';
import { isHost, runHost } from '../game/host.js';
import { playersArray } from '../game/rules.js';
import { playRoomEffects } from '../ui/effects.js';
import { renderHostPanel } from './hostPanel.js';
import { trackCountdown } from '../ui/countdown.js';
import { updateTopbar } from '../ui/router.js';
import { forgetSession } from './session.js';
import { renderBoard } from './board.js';
import { renderLobby } from './lobby.js';
import { renderNight } from './night.js';
import { renderDay } from './day.js';
import { renderDayEnd } from './dayEnd.js';

const PHASE_VIEWS = {
  lobby: renderLobby,
  night: renderNight,
  day: renderDay,
  vote: renderDay,
  day_end: renderDayEnd,
  ended: renderDayEnd
};

export function renderRoom(room) {
  const st = room.state;
  const { round } = st;
  const me = room.players && room.players[uid];
  if (state.roleMode === 'player' && (!me || me.left)) return forgetSession('Odadan çıkarıldın.');

  updateTopbar();
  // Evre değişince önceki seçimler silinir ve gizli bilgiler yeniden örtülür
  if (state.lastPhaseKey !== `${st.matchId}_${st.phase}_${round}`) resetSelections();
  trackCountdown(st);
  playRoomEffects(st, round);

  const view = state.roleMode === 'board' ? renderBoard : PHASE_VIEWS[st.phase];
  const list = playersArray(room);
  if (view) view(room, { st, round, me, list });
  renderHostPanel(room, { st, list });
  if (isHost(room) && state.roleMode !== 'board') runHost();
}
