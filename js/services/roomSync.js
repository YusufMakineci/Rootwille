// Odanın bu cihazdaki kopyasını günceller ve her değişiklikte ekranı çizdirir.
import { state } from '../state.js';
import { subscribe, patchNode, readNode, setPath } from './roomStore.js';

let room = null;
let unsubscribe = null;
let renderRoom = () => {};
let handleClosed = () => {};
let handleMissing = () => {};

export const getRoom = () => room;

export function render() {
  if (room && unsubscribe) renderRoom(room);
}

export function leaveRoom() {
  if (unsubscribe) unsubscribe();
  unsubscribe = null;
  room = null;
}

export function enterRoom() {
  leaveRoom();
  let stopped = false;
  let stopStream = null;
  unsubscribe = () => {
    stopped = true;
    if (stopStream) stopStream();
  };
  stopStream = subscribe(state.roomCode, (path, value, more) => {
    if (stopped) return;
    const existed = Boolean(room);
    room = setPath(room, path, value);
    if (more) return;
    if (room && room.state) render();
    else if (existed) {
      room = null;
      handleClosed();
    } else handleMissing();
  });
}

// Değişikliği hemen bu ekrana uygular, sonra gönderir. Gönderilemezse geri alır ve false döner.
export async function commit(changes) {
  const code = state.roomCode;
  const before = structuredClone(room);
  Object.entries(changes).forEach(([path, value]) => { room = setPath(room, path, value); });
  render();
  try {
    await patchNode(code, changes);
    return true;
  } catch (_e) {
    const latest = await readNode(code).catch(() => before);
    if (unsubscribe && state.roomCode === code) {
      room = latest;
      render();
    }
    return false;
  }
}

export function initRoomSync({ onRender, onClosed, onMissing }) {
  renderRoom = onRender;
  handleClosed = onClosed;
  handleMissing = onMissing;
}
