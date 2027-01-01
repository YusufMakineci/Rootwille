import { FB_KEY, DEFAULT_FB, UID_KEY } from './config.js';

// Bu cihazın kalıcı oyuncu kimliği.
export const uid = localStorage.getItem(UID_KEY) || ('p_' + Math.random().toString(36).slice(2, 10));
localStorage.setItem(UID_KEY, uid);

export const randomRoomCode = () => String(Math.floor(1000 + Math.random() * 9000));

// Yalnızca bu cihaza ait durum. Ortak oyun durumu odanın kendisindedir (services/roomSync.js).
export const state = {
  fbUrl: localStorage.getItem(FB_KEY) || DEFAULT_FB,
  roomCode: randomRoomCode(),
  roleMode: null, // null | 'host' | 'player' | 'board'

  myName: '',
  myPhoto: '',
  hostPlays: true,

  // Gönderilmemiş seçimler ve gizli bilgilerin ekranda açık olup olmadığı
  selectedTarget: null,
  sentTarget: undefined, // bu gece gönderilen hedef; sayfa yenilendiyse bilinmez
  selectedVote: null,
  secretShown: false,

  // Son görülen evre: efektler ve seçimlerin sıfırlanması evre başına bir kez olur
  lastPhaseKey: ''
};

export function resetSelections() {
  state.selectedTarget = null;
  state.sentTarget = undefined;
  state.selectedVote = null;
  state.secretShown = false;
}
