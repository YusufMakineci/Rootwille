import { photoOf } from '../services/photos.js';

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

// Her oyuncu köyde bir evdir; fotoğrafı penceresinde görünür, elenince ışığı söner.
export function windowHtml(player) {
  const photo = photoOf(player);
  return `<span class="window">${photo ? `<img src="${photo}" alt="" />` : '<span class="no-photo"></span>'}</span>`;
}

export const houseHtml = (p, extra = '') =>
  `<div class="house ${p.alive ? '' : 'dead'}">${windowHtml(p)}<b>${escapeHtml(p.name)}</b>${extra}</div>`;

// Tek seçimli evler (gece hedefi ve oylama).
export function renderTargets(box, players, selectedId, onSelect) {
  setHtml(box, players.map(p => `<button class="house" data-id="${escapeHtml(p.id)}">${windowHtml(p)}<b>${escapeHtml(p.name)}</b></button>`).join(''));
  [...box.children].forEach(b => {
    b.classList.toggle('picked', b.dataset.id === selectedId);
    b.setAttribute('aria-pressed', b.dataset.id === selectedId);
    b.onclick = () => onSelect(b.dataset.id);
  });
}
