export const FB_KEY = 'rootville_fb_url';
export const DEFAULT_FB = 'https://rootwille-default-rtdb.firebaseio.com';
export const UID_KEY = 'rootville_uid';

export const MIN_PLAYERS = 4;
export const MAX_NAME = 16;
// Evre süreleri saniyedir; kurucu lobide her birini adım adım değiştirir. Süre dolunca göndermeyenler atlanır.
export const DURATIONS = {
  night: { label: 'GECE', start: 90, min: 30, max: 240, step: 15 },
  day: { label: 'TARTIŞMA', start: 180, min: 30, max: 900, step: 30 },
  vote: { label: 'OYLAMA', start: 60, min: 30, max: 240, step: 15 }
};
// İlk gece herkes rolünü okuduğu için daha uzundur.
export const FIRST_NIGHT_EXTRA = 30;
// Kurucunun maç sırasında bir basışta ekleyip çıkardığı süre (saniye)
export const TIME_STEP = 30;

// isBad: virüs takımı. looksBad: analist taramasında virüs görünür.
export const ROLES = {
  HACKER: { label: 'VİRÜS (HACKER)', short: 'Virüs', color: '#ff6b6b', isBad: true, looksBad: true, desc: 'Ekibinle aynı kişiyi seçin: gece en çok seçilen oyuncu sistemden düşer. Eşitlikte biri rastgele düşer; gece bitene kadar seçimini değiştirebilirsin.' },
  DDOS: { label: 'DDOS SALDIRGANI', short: 'DDoS', color: '#ff8fab', isBad: true, looksBad: true, desc: 'Virüs takımındasın. Seçtiğin kişinin bu geceki hamlesi çalışmaz. Aynı kişiyi üst üste seçemezsin.' },
  ANTIVIRUS: { label: 'ANTİVİRÜS', short: 'Antivirüs', color: '#38fedc', desc: 'Birini bu geceki saldırılardan koru. Aynı kişiyi üst üste koruyamazsın.' },
  ANALYST: { label: 'ANALİST (DEDEKTİF)', short: 'Analist', color: '#f5c518', desc: 'Birini tara. Sonucu sabah gizli raporunda görürsün. Dikkat: Truva Atı da virüs görünür!' },
  VIGILANTE: { label: 'GRİ ŞAPKA', short: 'Gri Şapka', color: '#ff9f43', usedDesc: 'Mermini kullandın. Gündüz oy kullanmaya devam et.', desc: 'Oyun boyunca tek mermin var. Birini vur ya da mermini sakla.' },
  BACKUP: { label: 'YEDEKLEME', short: 'Yedekleme', color: '#7ab8ff', usedDesc: 'Yedeğini kullandın. Gündüz oy kullanmaya devam et.', desc: 'Oyun boyunca bir kez, elenmiş birini ertesi sabah oyuna geri getirebilirsin. Dikkat: elenen bir virüs de geri gelebilir.' },
  JESTER: { label: 'SOYTARI', short: 'Soytarı', color: '#e879f9', desc: 'Tek başınasın: gündüz oylamasında kendini attırırsan oyunu kazanırsın! Gece ölürsen kazanamazsın.' },
  TROJAN: { label: 'TRUVA ATI', short: 'Truva Atı', color: '#c4b5fd', desc: 'Köylüsün ama Analist seni virüs görür. Masum olduğuna herkesi ikna et!' },
  ENGINEER: { label: 'KÖYLÜ', short: 'Köylü', color: '#11d95e', desc: 'Özel gücün yok. Sabah tartışmasında virüsleri bul!' }
};

// Maç sürerken elenenin rolü değil, yalnızca virüs takımından (Virüs ya da DDoS) olup olmadığı açıklanır. Roller maç sonunda açılır.
export const teamReveal = (isBad) => (isBad ? 'Virüs takımındandı' : 'Virüs değildi');

export const WINNERS = {
  VILLAGE: 'KÖYLÜLER KAZANDI!',
  VIRUS: 'VİRÜSLER KAZANDI!',
  JESTER: 'SOYTARI KAZANDI!'
};

export const WIN_REASONS = {
  [WINNERS.VILLAGE]: 'Virüs takımından kimse kalmadı.',
  [WINNERS.VIRUS]: 'Virüs takımı hayattakilerin en az yarısına ulaştı, artık oylamayla durdurulamaz.',
  [WINNERS.JESTER]: 'Soytarı oylamada kendini attırdı.'
};
