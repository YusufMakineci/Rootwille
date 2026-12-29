export const FB_KEY = 'rootville_fb_url';
export const DEFAULT_FB = 'https://rootwille-default-rtdb.firebaseio.com';
export const UID_KEY = 'rootville_uid';

export const MIN_PLAYERS = 4;

export const ROLES = {
  HACKER: { label: 'IMPOSTOR (HACKER)', desc: 'Gece bir oyuncuyu sistemden düşür!', isBad: true },
  ANTIVIRUS: { label: 'ANTİVİRÜS (DOKTOR)', desc: 'Gece bir oyuncuyu korumaya al!', isBad: false },
  ANALYST: { label: 'ANALİST (DEDEKTİF)', desc: 'Gece bir oyuncuyu tara: Impostor mu?', isBad: false },
  ENGINEER: { label: 'CREWMATE (MÜHENDİS)', desc: 'Sabah tartışmasında Impostor\'ı bul!', isBad: false }
};
