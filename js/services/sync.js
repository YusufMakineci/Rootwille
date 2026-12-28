// Telefon -> tahta senkronu: localStorage + BroadcastChannel (aynı tarayıcı), Firebase RTDB (farklı cihaz).
import { FB_KEY } from '../config.js';
import { state } from '../state.js';

const POLL_MS = 1500;
const bc = ('BroadcastChannel' in window) ? new BroadcastChannel('rootville_amongus_sync') : null;
let pollTimer = null;

const storageKey = () => 'rootville_summary_' + state.roomCode;
const cleanUrl = (url) => (url || '').trim().replace(/\/+$/, '');
const summaryUrl = () => `${cleanUrl(state.fbUrl)}/rooms/${encodeURIComponent(state.roomCode)}/summary.json`;

export const isRemoteEnabled = () => cleanUrl(state.fbUrl).startsWith('http');

export function saveFirebaseUrl(url) {
  state.fbUrl = cleanUrl(url);
  localStorage.setItem(FB_KEY, state.fbUrl);
}

export async function pushSummary(payload, onStatus) {
  try { localStorage.setItem(storageKey(), JSON.stringify(payload)); } catch (_e) {}
  if (bc) { try { bc.postMessage({ code: state.roomCode, payload }); } catch (_e) {} }

  if (!isRemoteEnabled()) {
    onStatus('Yerel özet güncellendi.');
    return;
  }
  try {
    onStatus('Tahtaya otomatik gönderiliyor...');
    const res = await fetch(summaryUrl(), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    onStatus('✓ Tahtaya otomatik gönderildi!');
  } catch (_e) {
    onStatus('⚠ Gönderim hatası (bağlantıyı kontrol et).');
  }
}

export function stopPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}

export function startPolling(onSummary) {
  stopPolling();
  const pull = async () => {
    if (isRemoteEnabled()) {
      try {
        const res = await fetch(`${summaryUrl()}?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data) onSummary(data);
        }
      } catch (_e) {}
    }
    try {
      const raw = localStorage.getItem(storageKey());
      if (raw) onSummary(JSON.parse(raw));
    } catch (_e) {}
  };
  pull();
  pollTimer = setInterval(pull, POLL_MS);
}

export function onBroadcast(onSummary) {
  if (!bc) return;
  bc.onmessage = (e) => {
    if (e.data && e.data.code === state.roomCode && e.data.payload) onSummary(e.data.payload);
  };
}
