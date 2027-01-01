// Fotoğraflar odadan ayrı durur ve her cihaz bir fotoğrafı yalnızca bir kez indirir.
import { state } from '../state.js';
import { readNode, writeNode } from './roomStore.js';

const CACHE_KEY = 'rootville_photos';
const MAX_TRIES = 5;
const RETRY_MS = 4000;
const VALID_PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

const photosPath = (code) => `${code}_photos`;
const tries = new Map();
let cache = { code: null, items: {} };
try { cache = JSON.parse(localStorage.getItem(CACHE_KEY)) || cache; } catch (_e) {}
let onLoaded = () => {};

export function initPhotos(callback) {
  onLoaded = callback;
}

function remember(key, photo) {
  if (cache.code !== state.roomCode) cache = { code: state.roomCode, items: {} };
  cache.items[key] = photo;
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch (_e) {}
}

async function load(id, key, cacheId) {
  let photo = null;
  try { photo = await readNode(`${photosPath(state.roomCode)}/${id}`); } catch (_e) {}
  if (typeof photo === 'string' && VALID_PHOTO.test(photo)) {
    remember(key, photo);
    onLoaded();
  } else if (tries.get(cacheId) < MAX_TRIES) {
    setTimeout(() => load(id, key, cacheId), RETRY_MS);
    tries.set(cacheId, tries.get(cacheId) + 1);
  }
}

// photoV, oyuncu fotoğrafını değiştirince değişir; 0 ise fotoğraf yoktur.
export function photoOf({ id, photoV }) {
  if (!photoV) return '';
  const key = `${id}_${photoV}`;
  if (cache.code === state.roomCode && cache.items[key]) return cache.items[key];
  const cacheId = `${state.roomCode}_${key}`;
  if (!tries.has(cacheId)) {
    tries.set(cacheId, 1);
    load(id, key, cacheId);
  }
  return '';
}

export async function savePhoto(id, photo) {
  if (!photo) return 0;
  const photoV = Date.now();
  await writeNode(`${photosPath(state.roomCode)}/${id}`, photo);
  remember(`${id}_${photoV}`, photo);
  return photoV;
}

// Fotoğraflar bu cihazda da kalmasın diye odadan çıkınca silinir.
export function forgetPhotos() {
  cache = { code: null, items: {} };
  tries.clear();
  localStorage.removeItem(CACHE_KEY);
}

export const deletePhoto = (code, id) => writeNode(`${photosPath(code)}/${id}`, null);
export const deletePhotos = (code) => writeNode(photosPath(code), null);
