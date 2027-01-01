// Fotoğrafı olmayan oyuncuların avatarları. Odada herkese farklı biri düşer (game/host.js dağıtır).
export const AVATARS = [
  ['🦊', '#7c3aed'], ['🐼', '#0f766e'], ['🦁', '#1d4ed8'], ['🐸', '#be185d'], ['🐙', '#ca8a04'], ['🦉', '#15803d'],
  ['🐧', '#c2410c'], ['🐯', '#0e7490'], ['🐨', '#9f1239'], ['🦄', '#3f6212'], ['🐢', '#6b21a8'], ['🐳', '#b45309'],
  ['🐝', '#1e40af'], ['🐷', '#166534'], ['🐵', '#4338ca'], ['🐔', '#115e59'], ['🦋', '#a16207'], ['🐰', '#be123c'],
  ['🦈', '#a21caf'], ['🐊', '#9a3412'], ['🐮', '#047857'], ['🦖', '#86198f'], ['🐞', '#075985'], ['🦔', '#4d7c0f']
].map(([icon, color]) => ({ icon, color }));

// Numara henüz dağıtılmadıysa herkeste aynı nötr yüz görünür.
export const avatarOf = (player) => AVATARS[player && player.av] || { icon: '👤', color: '#334155' };
