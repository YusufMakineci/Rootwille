// Oyun sırasında ekranın kapanmasını önler; kurucunun telefonu kilitlenirse oyun ilerlemez.
let wanted = false;

async function request() {
  try { await navigator.wakeLock.request('screen'); } catch (_e) {} // desteklenmiyorsa sorun değil
}

export function keepScreenOn() {
  if (!wanted) document.addEventListener('visibilitychange', () => { if (!document.hidden) request(); });
  wanted = true;
  request();
}
