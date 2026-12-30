// Veri katmanı: Firebase RTDB (REST + canlı akış). Adres boşsa aynı tarayıcının sekmeleri arasında yerel çalışır.
import { FB_KEY } from '../config.js';
import { state } from '../state.js';

const FALLBACK_POLL_MS = 3000;
const LOCAL_PREFIX = 'rootville_v2_';

const cleanUrl = (url) => (url || '').trim().replace(/\/+$/, '');
const nodeUrl = (path) => `${cleanUrl(state.fbUrl)}/rooms/${path}.json`;

export const hasFirebase = () => cleanUrl(state.fbUrl).startsWith('http');

export function saveFirebaseUrl(url) {
  state.fbUrl = cleanUrl(url);
  localStorage.setItem(FB_KEY, state.fbUrl);
}

// Firebase gibi: null silmek demektir, yol '/' ile iner.
export function setPath(root, path, value) {
  const parts = path.split('/').filter(Boolean);
  if (!parts.length) return value;
  const tree = root || {};
  const last = parts.pop();
  let cursor = tree;
  parts.forEach(key => {
    if (!cursor[key] || typeof cursor[key] !== 'object') cursor[key] = {};
    cursor = cursor[key];
  });
  if (value === null || value === undefined) delete cursor[last];
  else cursor[last] = value;
  return tree;
}

async function request(method, path, body) {
  const res = await fetch(nodeUrl(path), {
    method,
    cache: 'no-store',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Yazmalar aynı sonucu verdiği için güvenle yinelenebilir.
async function requestWithRetry(method, path, body) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await request(method, path, body);
    } catch (e) {
      if (attempt === 3) throw e;
      await wait(400 * attempt);
    }
  }
}

const local = {
  read(path) {
    try { return JSON.parse(localStorage.getItem(LOCAL_PREFIX + path)); } catch (_e) { return null; }
  },
  write(path, value) {
    if (value === null) localStorage.removeItem(LOCAL_PREFIX + path);
    else localStorage.setItem(LOCAL_PREFIX + path, JSON.stringify(value));
  }
};

export async function readNode(path) {
  return hasFirebase() ? requestWithRetry('GET', path) : local.read(path);
}

export async function writeNode(path, value) {
  if (hasFirebase()) await requestWithRetry(value === null ? 'DELETE' : 'PUT', path, value === null ? undefined : value);
  else local.write(path, value);
}

// Yalnızca verilen yolları tek seferde yazar; kimse başkasının kaydını ezmez.
export async function patchNode(path, changes) {
  if (hasFirebase()) return requestWithRetry('PATCH', path, changes);
  let tree = local.read(path);
  Object.entries(changes).forEach(([p, value]) => { tree = setPath(tree, p, value); });
  local.write(path, tree);
}

// Odayı bir kez indirir, sonra yalnızca değişen parçaları alır. onChange(path, value) çağırır.
export function subscribe(code, onChange) {
  if (!hasFirebase()) {
    const key = LOCAL_PREFIX + code;
    const listener = (e) => { if (e.key === key) onChange('/', local.read(code)); };
    window.addEventListener('storage', listener);
    onChange('/', local.read(code));
    return () => window.removeEventListener('storage', listener);
  }

  let source = null;
  let pollTimer = null;
  let closed = false;

  const poll = async () => {
    try {
      const room = await request('GET', code);
      if (!closed && pollTimer) onChange('/', room);
    } catch (_e) {}
  };
  const startFallback = () => {
    if (closed || pollTimer) return;
    pollTimer = setInterval(poll, FALLBACK_POLL_MS);
    poll();
  };
  const stopFallback = () => {
    clearInterval(pollTimer);
    pollTimer = null;
  };
  const open = () => {
    if (source) source.close();
    source = new EventSource(nodeUrl(code));
    source.addEventListener('put', (e) => {
      stopFallback();
      const { path, data } = JSON.parse(e.data);
      onChange(path, data);
    });
    source.addEventListener('patch', (e) => {
      const { path, data } = JSON.parse(e.data);
      Object.entries(data).forEach(([key, value], i, all) => onChange(`${path}/${key}`, value, i < all.length - 1));
    });
    source.addEventListener('cancel', startFallback);
    source.onerror = startFallback; // tarayıcı akışı yeniden kurunca ilk 'put' yoklamayı durdurur
  };
  // Telefon kilitlenince akış sessizce kopabilir
  const onVisible = () => { if (!document.hidden) open(); };

  open();
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    closed = true;
    source.close();
    stopFallback();
    document.removeEventListener('visibilitychange', onVisible);
  };
}
