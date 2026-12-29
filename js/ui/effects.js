// Oda durumundan tetiklenen, her olay için bir kez oynayan ses ve animasyonlar.
import { state } from '../state.js';
import { playEject, playRooster, playStart, playApplauseAndFanfare } from '../services/audio.js';
import { $ } from './dom.js';

function playEjection(ejected) {
  if (!ejected || !ejected.key || ejected.key === state.lastEjectKey) return;
  state.lastEjectKey = ejected.key;
  const overlay = $('ejectOverlay');
  if (ejected.photo) $('ejectPhoto').src = ejected.photo;
  $('ejectPhoto').classList.toggle('hidden', !ejected.photo);
  $('ejectFallback').classList.toggle('hidden', Boolean(ejected.photo));
  $('ejectText').textContent = `${ejected.name} uzaya fırlatıldı!`;
  $('ejectSub').textContent = ejected.role ? `${ejected.role} idi` : '';
  overlay.classList.remove('hidden');
  playEject();
  setTimeout(() => overlay.classList.add('hidden'), 4600);
}

export function playRoomEffects(st, round) {
  playEjection(st.summary && st.summary.ejected);

  const phaseKey = `${st.phase}_${round}`;
  if (phaseKey !== state.lastPhaseSoundKey) {
    state.lastPhaseSoundKey = phaseKey;
    if (st.phase === 'day') playRooster();
    if (st.phase === 'night') playStart();
  }

  const winKey = `${state.roomCode}_${st.winner}_${round}`;
  if (st.winner && winKey !== state.lastWinSoundKey) {
    state.lastWinSoundKey = winKey;
    playApplauseAndFanfare();
  }
}
