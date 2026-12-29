import { FB_KEY, DEFAULT_FB, UID_KEY } from './config.js';

// Bu cihazın kalıcı oyuncu kimliği.
export const uid = localStorage.getItem(UID_KEY) || ('p_' + Math.random().toString(36).slice(2, 10));
localStorage.setItem(UID_KEY, uid);

export const randomRoomCode = () => String(Math.floor(1000 + Math.random() * 9000));

// Yalnızca bu cihaza ait durum. Ortak oyun durumu odanın kendisindedir (services/roomStore.js).
export const state = {
  fbUrl: localStorage.getItem(FB_KEY) || DEFAULT_FB,
  roomCode: randomRoomCode(),
  roleMode: null, // null | 'host' | 'player' | 'board'
  room: null,     // odanın son görülen hali

  myName: '',
  myPhoto: '',
  customRoles: { hackers: 1, antivirus: 1, analyst: 1 },

  // Gönderilmemiş seçimler
  selectedTarget: null,
  selectedVote: null,
  scannedResult: null,

  // Aynı oda durumu tekrar tekrar geldiği için efektlerin bir kez oynamasını sağlar
  lastEjectKey: '',
  lastPhaseSoundKey: '',
  lastWinSoundKey: ''
};

export function resetSelections() {
  state.selectedTarget = null;
  state.selectedVote = null;
  state.scannedResult = null;
}
