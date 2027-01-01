// Oda durumundan tetiklenen, her olay için bir kez oynayan ses ve animasyonlar.
import { state } from '../state.js';
import { playEject, playRooster, playStart, playApplauseAndFanfare } from '../services/audio.js';
import { photoOf } from '../services/photos.js';
import { avatarOf } from '../avatars.js';
import { $, toggleHidden } from './dom.js';

function playEjection(ejected) {
  const photo = photoOf(ejected);
  if (photo) $('ejectPhoto').src = photo;
  toggleHidden('ejectPhoto', !photo);
  toggleHidden('ejectFallback', photo);
  const { icon, color } = avatarOf(ejected);
  $('ejectFallback').textContent = icon;
  $('ejectFallback').style.background = color;
  $('ejectText').textContent = `${ejected.name} uzaya fırlatıldı!`;
  $('ejectSub').textContent = ejected.reveal;
  toggleHidden('ejectOverlay', false);
  playEject();
  setTimeout(() => toggleHidden('ejectOverlay', true), 4600);
}

export function playRoomEffects(st, round) {
  const phaseKey = `${st.matchId}_${st.phase}_${round}`;
  if (phaseKey === state.lastPhaseKey) return;
  state.lastPhaseKey = phaseKey;

  if (st.phase === 'day') playRooster();
  if (st.phase === 'night' || st.phase === 'vote') playStart();
  if (st.summary && st.summary.ejected) playEjection(st.summary.ejected);
  if (st.winner) playApplauseAndFanfare();
}
