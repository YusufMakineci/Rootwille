import { FB_KEY, DEFAULT_FB } from './config.js';

export const randomRoomCode = () => String(Math.floor(1000 + Math.random() * 9000));

// Uygulamanın tek paylaşılan durumu. Kalıcı olan tek alan fbUrl (localStorage).
export const state = {
  // Bağlantı
  fbUrl: localStorage.getItem(FB_KEY) || DEFAULT_FB,
  roomCode: randomRoomCode(),

  // Kurulum
  names: ['Yusuf', 'Ali', 'Can', 'Emre', 'Burak', 'Mert'],
  customRoles: { hackers: 1, antivirus: 1, analyst: 1 },

  // Oyun
  players: [], // { id, name, role, alive, status, photo }
  round: 1,

  // Fotoğraf kaydı
  photoIdx: 0,
  currentPhotoData: null,

  // Gece
  turnQueue: [],
  turnIdx: 0,
  selectedId: null,
  hackerTarget: null,
  protectedTarget: null,
  scanDone: false,
  morningText: '',

  // Oylama
  voteQueue: [],
  voteIdx: 0,
  voteTarget: null,
  voteTallies: {},
  passVotes: 0,

  // Son oynatılan fırlatma animasyonu (tahta aynı özeti tekrar tekrar çeker)
  lastEjectId: null
};

export const findPlayer = (id) => state.players.find(p => p.id === id);
export const alivePlayers = () => state.players.filter(p => p.alive);
