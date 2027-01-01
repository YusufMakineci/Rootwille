// Gece, tartışma ve oylama sayacı. Süreyi kurucunun cihazı bitirir; burada yalnızca kalan süre gösterilir.
import { render } from '../services/roomSync.js';

const URGENT_SECONDS = 15;
const HOST_LATE_MS = 8000;

let shownKey = '';
let endsAt = 0;
let hostEndsAt = 0; // kurucunun son yazdığı bitiş anı
let timer = null;
let justWoke = false;
document.addEventListener('visibilitychange', () => { if (!document.hidden) justWoke = true; });

const secondsLeft = () => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));

export const isUrgent = () => secondsLeft() <= URGENT_SECONDS;

export function clockText() {
  const left = secondsLeft();
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}

// Cihazların saatleri farklı olabilir. Evrenin başladığı ana tanık olan cihaz süreyi kendi
// saatiyle sayar; sayfayı sonradan açan ya da kilitten çıkan ise kurucunun bitiş saatine güvenir.
export function trackCountdown(st) {
  const key = `${st.matchId}_${st.phase}_${st.round}`;
  if (key !== shownKey) {
    const localEnd = Date.now() + st.phaseMs;
    endsAt = shownKey && !justWoke ? localEnd : Math.min(st.endsAt, localEnd);
    shownKey = key;
    justWoke = false;
  } else if (st.endsAt !== hostEndsAt) {
    endsAt += st.endsAt - hostEndsAt; // kurucu süreyi uzattı ya da kısalttı
  }
  hostEndsAt = st.endsAt;
  clearTimeout(timer);
  // Tam saniyede uyanır; render bu fonksiyonu yeniden çağırarak sayacı sürdürür
  if (st.phaseMs) timer = setTimeout(render, ((endsAt - Date.now()) % 1000 + 1000) % 1000 + 5);
}

// Süre dolduğu halde evre değişmediyse kurucunun cihazı kapalı ya da kilitlidir.
export const isHostLate = () => Date.now() - endsAt > HOST_LATE_MS;

// Odadan çıkınca: sonraki odaya giren cihaz evrenin başına tanık olmamıştır.
export function stopCountdown() {
  clearTimeout(timer);
  shownKey = '';
}
