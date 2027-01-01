import { photoOf } from '../services/photos.js';
import { avatarOf } from '../avatars.js';

export const $ = (id) => document.getElementById(id);

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
// Odadan gelen her metin HTML'e bununla yazılmalıdır.
export const escapeHtml = (text) => String(text ?? '').replace(/[&<>"']/g, c => ESCAPES[c]);

export const toggleHidden = (id, hidden) => $(id).classList.toggle('hidden', Boolean(hidden));

let toastTimer = null;
export function showToast(msg) {
  $('toast').textContent = msg;
  toggleHidden('toast', false);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toggleHidden('toast', true), 2600);
}

export const showSendError = () => showToast('Bağlantı hatası, tekrar dene.');

// Girişteki ilk 4 rakamı döndürür; eksikse null.
export function readRoomCode(inputId) {
  const code = ($(inputId).value || '').replace(/\D/g, '').slice(0, 4);
  return code.length === 4 ? code : null;
}

// İçerik aynıysa DOM'a dokunmaz; yoksa her güncellemede basılan butonlar silinip dokunuşlar kaybolurdu.
const rendered = new WeakMap();
export function setHtml(el, html) {
  if (rendered.get(el) === html) return false;
  rendered.set(el, html);
  el.innerHTML = html;
  return true;
}

// Oyuncunun fotoğrafı, yoksa kendine özel avatarı.
export function avatarHtml(player, cls = 'player-avatar-sm') {
  const photo = photoOf(player);
  if (photo) return `<img src="${photo}" class="${cls}" alt="" />`;
  const { icon, color } = avatarOf(player);
  return `<span class="${cls} avatar" style="background:${color}">${icon}</span>`;
}

export function playerCardHtml(p, badgesHtml) {
  return `
    <div class="p-card ${p.alive ? '' : 'dead'}">
      <div style="display:flex;align-items:center;gap:10px;">${avatarHtml(p)}<span class="p-name">${escapeHtml(p.name)}</span></div>
      ${badgesHtml}
    </div>
  `;
}

// Tek seçimli oyuncu butonları (gece hedefi ve oylama).
export function renderTargets(box, players, selectedId, selectedClass, onSelect) {
  const html = players.map(p =>
    `<button class="target-btn" data-id="${escapeHtml(p.id)}">${avatarHtml(p)}<span>${escapeHtml(p.name)}</span></button>`
  ).join('');
  setHtml(box, html);
  [...box.children].forEach(b => {
    b.className = 'target-btn' + (b.dataset.id === selectedId ? ' ' + selectedClass : '');
    b.onclick = () => onSelect(b.dataset.id);
  });
}
