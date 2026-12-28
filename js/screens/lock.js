// Telefon elden ele geçerken gizliliği koruyan ara ekran (gece ve oylama ortak kullanır).
import { $, setPhotoOrFallback } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';

export function openLock(player, phaseLabel, onReveal) {
  $('lockPhase').textContent = phaseLabel;
  $('lockName').textContent = `${player.name}, sıra sizde!`;
  setPhotoOrFallback($('lockPhoto'), $('lockVisor'), player.photo);
  $('btnRevealSecret').onclick = onReveal;
  showScreen('screenLock');
}
