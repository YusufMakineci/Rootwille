// Odayı izler ve her yeni halini main.js'in bağladığı çizim fonksiyonuna iletir.
import { state } from '../state.js';
import { dbGet, onBroadcast } from './roomStore.js';

const POLL_MS = 1400;
let pollTimer = null;
let render = () => {};

export function applyRoom(room) {
  if (!room) return;
  state.room = room;
  render(room);
}

export async function refreshRoom() {
  applyRoom(await dbGet(state.roomCode));
}

export function stopPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}

export function startPolling() {
  stopPolling();
  refreshRoom();
  pollTimer = setInterval(refreshRoom, POLL_MS);
}

export function initRoomSync(renderRoom) {
  render = renderRoom;
  onBroadcast(applyRoom);
}
