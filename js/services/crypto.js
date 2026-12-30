// Rol, hamle ve oylar odaya yalnızca şifreli yazılır; veritabanını okuyan biri içeriği göremez.
// Her cihazın bir ECDH anahtar çifti vardır. Kurucu ile oyuncu, ortak bir AES-GCM anahtarı türetir.
const KEY_STORAGE = 'rootville_key';
const CURVE = { name: 'ECDH', namedCurve: 'P-256' };
const subtle = window.crypto && window.crypto.subtle; // yalnızca HTTPS veya localhost'ta bulunur

export const isCryptoReady = () => Boolean(subtle);

const toBase64 = (bytes) => btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
const fromBase64 = (text) => Uint8Array.from(atob(text), c => c.charCodeAt(0));
export const randomBase64 = (length) => toBase64(crypto.getRandomValues(new Uint8Array(length)));

let keyPair = null;
async function loadKeyPair() {
  let jwk = null;
  try { jwk = JSON.parse(localStorage.getItem(KEY_STORAGE)); } catch (_e) {}
  if (!jwk) {
    const pair = await subtle.generateKey(CURVE, true, ['deriveKey']);
    jwk = await subtle.exportKey('jwk', pair.privateKey);
    localStorage.setItem(KEY_STORAGE, JSON.stringify(jwk));
  }
  const privateKey = await subtle.importKey('jwk', jwk, CURVE, false, ['deriveKey']);
  return { privateKey, publicKey: `${jwk.x}.${jwk.y}` };
}
const myKeys = () => (keyPair = keyPair || loadKeyPair());

export const myPublicKey = async () => (await myKeys()).publicKey;

const sharedKeys = new Map();
export function sharedKey(theirPublicKey) {
  if (!sharedKeys.has(theirPublicKey)) {
    sharedKeys.set(theirPublicKey, (async () => {
      const [x, y] = theirPublicKey.split('.');
      const theirs = await subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x, y }, CURVE, false, []);
      const { privateKey } = await myKeys();
      return subtle.deriveKey({ name: 'ECDH', public: theirs }, privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    })());
  }
  return sharedKeys.get(theirPublicKey);
}

export const importTeamKey = (raw) => subtle.importKey('raw', fromBase64(raw), 'AES-GCM', false, ['encrypt', 'decrypt']);

// Uzunluk içeriği ele vermesin diye metin, size baytın katına tamamlanır.
export async function seal(key, value, size) {
  const json = new TextEncoder().encode(JSON.stringify(value));
  const padded = new Uint8Array(Math.ceil(json.length / size) * size).fill(32);
  padded.set(json);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, padded));
  const out = new Uint8Array(iv.length + data.length);
  out.set(iv);
  out.set(data, iv.length);
  return toBase64(out);
}

// seal() çıktısından ayırt edilemeyen rastgele veri.
export const fakeSeal = (size) => randomBase64(12 + size + 16);

export async function unseal(key, text) {
  try {
    const bytes = fromBase64(text);
    const data = await subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12));
    return JSON.parse(new TextDecoder().decode(data));
  } catch (_e) {
    return null;
  }
}

// Ekran çiziminde kullanılır: sonuç hazırsa döner, değilse undefined döner ve hazır olunca onReady çağrılır.
const opened = new Map();
export function peek(text, getKey, onReady) {
  if (!opened.has(text)) {
    opened.set(text, undefined);
    Promise.resolve().then(getKey).then(key => unseal(key, text)).catch(() => null)
      .then(value => { opened.set(text, value); onReady(); });
  }
  return opened.get(text);
}
