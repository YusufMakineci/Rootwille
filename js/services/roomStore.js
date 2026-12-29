// Oda kaydı: Firebase RTDB (cihazlar arası), localStorage + BroadcastChannel (aynı tarayıcının sekmeleri).
import { FB_KEY } from '../config.js';
import { state } from '../state.js';

const bc = ('BroadcastChannel' in window) ? new BroadcastChannel('rootville_online_sync') : null;

const cleanUrl = (url) => (url || '').trim().replace(/\/+$/, '');
const localKey = (code) => 'rootville_online_room_' + code;
const roomUrl = (code, path = '') => `${cleanUrl(state.fbUrl)}/rooms/${encodeURIComponent(code)}${path}.json`;

export const hasFirebase = () => cleanUrl(state.fbUrl).startsWith('http');

export function saveFirebaseUrl(url) {
  state.fbUrl = cleanUrl(url);
  localStorage.setItem(FB_KEY, state.fbUrl);
}

function saveLocal(code, room) {
  try { localStorage.setItem(localKey(code), JSON.stringify(room)); } catch (_e) {}
  if (bc) { try { bc.postMessage({ code, room }); } catch (_e) {} }
}

async function putRemote(url, value) {
  if (!hasFirebase()) return true;
  try {
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value)
    });
    return res.ok;
  } catch (_e) {
    return false;
  }
}

export async function dbGet(code) {
  let localRoom = null;
  try {
    const raw = localStorage.getItem(localKey(code));
    if (raw) localRoom = JSON.parse(raw);
  } catch (_e) {}

  if (!hasFirebase()) return localRoom;
  try {
    const res = await fetch(`${roomUrl(code)}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return localRoom;
    return (await res.json()) || localRoom;
  } catch (_e) {
    return localRoom;
  }
}

// Odanın tamamını yazar.
export async function dbPut(code, room) {
  room.updatedAt = Date.now();
  saveLocal(code, room);
  return putRemote(roomUrl(code), room);
}

// Yalnızca verilen yolu yazar; böylece oyuncular birbirinin hamlesini ezmez.
export async function dbPatch(code, path, value) {
  const room = (await dbGet(code)) || { code, players: {}, state: { phase: 'lobby', round: 1 } };
  const parts = path.split('/').filter(Boolean);
  const last = parts.pop();
  let cursor = room;
  parts.forEach(key => {
    if (!cursor[key] || typeof cursor[key] !== 'object') cursor[key] = {};
    cursor = cursor[key];
  });
  cursor[last] = value;
  room.updatedAt = Date.now();
  saveLocal(code, room);
  return putRemote(roomUrl(code, '/' + path), value);
}

export function onBroadcast(callback) {
  if (!bc) return;
  bc.onmessage = (e) => {
    if (e.data && e.data.code === state.roomCode && e.data.room) callback(e.data.room);
  };
}
