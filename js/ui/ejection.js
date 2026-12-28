import { state } from '../state.js';
import { playEliminateSound } from '../services/audio.js';
import { $, setPhotoOrFallback } from './dom.js';

export function playEjectionAnimation(ejected) {
  if (!ejected || ejected.id === state.lastEjectId) return;
  state.lastEjectId = ejected.id;
  const overlay = $('ejectOverlay');
  setPhotoOrFallback($('ejectPhoto'), $('ejectFallback'), ejected.photo);
  $('ejectText').textContent = `${ejected.name} uzaya fırlatıldı!`;
  $('ejectSub').textContent = ejected.role ? `${ejected.role} idi` : '';
  overlay.classList.remove('hidden');
  playEliminateSound();
  setTimeout(() => overlay.classList.add('hidden'), 5000);
}
