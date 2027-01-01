// Kurucunun maç içi paneli: süreyi ayarlar, kimin beklendiğini ve kimin çıktığını gösterir, oyuncu çıkarır, maçı iptal eder.
import { TIME_STEP } from '../config.js';
import { state, uid } from '../state.js';
import { isHost, kickPlayer, kicked, adjustTime, cancelMatch, nightWaiting, voteWaiting, submissions, IN_MATCH } from '../game/host.js';
import { $, escapeHtml, setHtml, showToast, showSendError, toggleHidden } from '../ui/dom.js';
import { clockText } from '../ui/countdown.js';

const EXPECTED = {
  night: (room) => nightWaiting(room).filter(p => !submissions(room, 'actions')[p.id]),
  vote: (room) => voteWaiting(room).filter(p => !submissions(room, 'votes')[p.id])
};

// Son çizimdeki oyuncular: kimin çıktığı ya da döndüğü bununla karşılaştırılarak bulunur
let seen = new Map();
let seenRoom = '';

function announceExits(room, list) {
  const now = new Map(list.map(p => [p.id, { name: p.name, away: Boolean(p.away), left: Boolean(p.left) }]));
  if (seenRoom === room.code) {
    seen.forEach((old, id) => {
      const p = now.get(id);
      if (old.left || kicked.has(id)) return;
      if (!p || (p.away && !old.away)) showToast(`${old.name} çıkış yaptı.`);
      else if (!p.away && old.away) showToast(`${p.name} geri döndü.`);
    });
  }
  list.forEach(p => { if (!p.left) kicked.delete(p.id); }); // çıkarılan kişi yeniden katıldıysa
  seen = now;
  seenRoom = room.code;
}

export function renderHostPanel(room, { st, list }) {
  const host = isHost(room) && state.roleMode !== 'board';
  if (host) announceExits(room, list);
  const show = host && IN_MATCH.includes(st.phase);
  toggleHidden('hostPanel', !show);
  if (!show) return;
  toggleHidden('hostTime', !st.endsAt);
  $('hostClock').textContent = clockText();
  const missing = EXPECTED[st.phase] ? EXPECTED[st.phase](room) : [];
  toggleHidden('hostWaiting', !missing.length);
  $('hostWaiting').textContent = `Beklenen: ${missing.map(p => p.name).join(', ')}`;
  const away = list.filter(p => p.away && !p.left);
  toggleHidden('hostAway', !away.length);
  $('hostAway').textContent = `Çıkış yapan: ${away.map(p => p.name).join(', ')}. Ana ekrandan "Odaya geri dön" ile dönebilir.`;
  setHtml($('hostPlayers'), list.filter(p => p.alive && p.id !== uid).map(p => `
    <div class="score-row">
      <b>${escapeHtml(p.name)}${p.away ? ' (çıktı)' : ''}</b>
      <button class="btn-chip red" data-kick="${escapeHtml(p.id)}" data-name="${escapeHtml(p.name)}">OYUNDAN ÇIKAR</button>
    </div>
  `).join(''));
}

export const hideHostPanel = () => {
  seenRoom = '';
  toggleHidden('hostPanel', true);
};

export function initHostPanel() {
  const run = async (sending) => { if (!await sending) showSendError(); };
  $('btnTimeLess').textContent = `-${TIME_STEP} SN`;
  $('btnTimeMore').textContent = `+${TIME_STEP} SN`;
  $('btnTimeLess').onclick = () => run(adjustTime(-1));
  $('btnTimeMore').onclick = () => run(adjustTime(1));
  $('btnCancelMatch').onclick = () => {
    if (window.confirm('Maç iptal edilsin mi? Bu maçtan kimse puan almaz, önceki puanlar kalır ve herkes lobiye döner.')) run(cancelMatch());
  };
  $('hostPlayers').onclick = (e) => {
    const { kick, name } = e.target.dataset;
    if (kick && window.confirm(`${name} oyundan elenir, virüs takımından olup olmadığı açıklanır ve bu maça geri dönemez. Çıkarılsın mı?`)) run(kickPlayer(kick));
  };
}
