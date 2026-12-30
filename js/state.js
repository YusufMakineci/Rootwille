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
  discussMinutes: 3,
  // auto: true iken dağılım oyuncu sayısına göre hesaplanır, diğer sayılar yalnızca elle ayarda geçerlidir
  customRoles: { auto: true, HACKER: 2, DDOS: 1, ANTIVIRUS: 1, ANALYST: 1, VIGILANTE: 1, BACKUP: 1, JESTER: 1, TROJAN: 1 },

  // Gönderilmemiş seçimler ve gizli bilgilerin ekranda açık olup olmadığı
  selectedTarget: null,
  selectedVote: null,
  secretShown: false,

  // Son görülen evre: efektler ve seçimlerin sıfırlanması evre başına bir kez olur
  lastPhaseKey: ''
};

export function resetSelections() {
  state.selectedTarget = null;
  state.selectedVote = null;
  state.secretShown = false;
}
