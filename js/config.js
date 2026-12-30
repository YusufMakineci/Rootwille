export const FB_KEY = 'rootville_fb_url';
export const DEFAULT_FB = 'https://rootwille-default-rtdb.firebaseio.com';
export const UID_KEY = 'rootville_uid';

export const MIN_PLAYERS = 4;
export const MAX_NAME = 16;
export const DISCUSS_MINUTES = [2, 3, 5];

// isBad: virüs takımı. looksBad: analist taramasında virüs görünür.
export const ROLES = {
  HACKER: { label: 'Virüs', short: 'Virüs', color: '#ff6b6b', isBad: true, looksBad: true, confirm: 'Hedefi gönder', desc: 'Ekibinle aynı kişiyi seçin: gece en çok seçilen oyuncu sistemden düşer.' },
  DDOS: { label: 'DDoS', short: 'DDoS', color: '#ff8fab', isBad: true, looksBad: true, confirm: 'Saldır', desc: 'Virüs takımındasın. Seçtiğin kişinin bu geceki hamlesi çalışmaz. Aynı kişiyi üst üste seçemezsin.' },
  ANTIVIRUS: { label: 'Antivirüs', short: 'Antivirüs', color: '#38fedc', confirm: 'Koru', desc: 'Birini bu geceki saldırılardan koru. Aynı kişiyi üst üste koruyamazsın.' },
  ANALYST: { label: 'Analist', short: 'Analist', color: '#f5c518', confirm: 'Tara', desc: 'Birini tara. Sonucu sabah gizli raporunda görürsün. Dikkat: Truva Atı da virüs görünür!' },
  VIGILANTE: { label: 'Gri Şapka', short: 'Gri Şapka', color: '#ff9f43', confirm: 'Ateş et', skip: 'Bu gece ateş etme', usedDesc: 'Mermini kullandın. Gündüz oy kullanmaya devam et.', desc: 'Oyun boyunca tek mermin var. Birini vur ya da mermini sakla.' },
  BACKUP: { label: 'Yedekleme', short: 'Yedekleme', color: '#7ab8ff', confirm: 'Geri getir', skip: 'Bu gece kullanma', usedDesc: 'Yedeğini kullandın. Gündüz oy kullanmaya devam et.', desc: 'Oyun boyunca bir kez, elenmiş birini ertesi sabah oyuna geri getirebilirsin.' },
  JESTER: { label: 'Soytarı', short: 'Soytarı', color: '#e879f9', desc: 'Tek başınasın: gündüz oylamasında kendini attırırsan oyunu kazanırsın!' },
  TROJAN: { label: 'Truva Atı', short: 'Truva Atı', color: '#c4b5fd', desc: 'Köylüsün ama Analist seni virüs görür. Masum olduğuna herkesi ikna et!' },
  ENGINEER: { label: 'Köylü', short: 'Köylü', color: '#11d95e', desc: 'Özel gücün yok. Sabah tartışmasında virüsleri bul!' }
};

export const WINNERS = {
  VILLAGE: 'KÖYLÜLER KAZANDI!',
  VIRUS: 'VİRÜSLER KAZANDI!',
  JESTER: 'SOYTARI KAZANDI!'
};

// Rol kartının ve kazanan ekranının rengi (css/base.css, css/game.css).
export const teamOfRole = (role) => (ROLES[role].isBad ? 'virus' : role === 'JESTER' ? 'jester' : 'village');
export const WIN_SCENES = { [WINNERS.VILLAGE]: 'village', [WINNERS.VIRUS]: 'virus', [WINNERS.JESTER]: 'jester' };
