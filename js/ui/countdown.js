// Tartışma sayacı. Süreyi kurucunun cihazı bitirir; burada yalnızca kalan süre gösterilir.
import { render } from '../services/roomSync.js';

const URGENT_SECONDS = 15;

let shownKey = '';
let endsAt = 0;
let timer = null;

const secondsLeft = () => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));

export const isUrgent = () => secondsLeft() <= URGENT_SECONDS;

export function clockText() {
  const left = secondsLeft();
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}

// Cihazların saatleri farklı olabilir. Tartışmanın başladığı ana tanık olan cihaz süreyi kendi
// saatiyle sayar; sayfayı sonradan açan ise kurucunun bitiş saatine güvenir.
export function trackCountdown(st) {
  const key = `${st.matchId}_${st.phase}_${st.round}`;
  if (key !== shownKey) {
    const sawNight = shownKey === `${st.matchId}_night_${st.round}`;
    shownKey = key;
    if (st.phase === 'day') {
      const localEnd = Date.now() + st.discussMs;
      endsAt = sawNight ? localEnd : Math.min(st.endsAt, localEnd);
    }
  }
  clearTimeout(timer);
  // Tam saniyede uyanır; render bu fonksiyonu yeniden çağırarak sayacı sürdürür
  if (st.phase === 'day') timer = setTimeout(render, ((endsAt - Date.now()) % 1000 + 1000) % 1000 + 5);
}
