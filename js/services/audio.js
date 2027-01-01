// --- TAM WEB AUDIO API (AMBIENT MÜZİK, CLICK, BAŞLANGIÇ, HOROZ, ELENME, ALKIŞ) ---
export const audio = {
  ctx: null,
  muted: true,
  musicPlaying: false,
  musicTimer: null,
  chordIdx: 0
};

// Telefon sessiz, TV sesli başlar; kullanıcının seçimi ikisi için ayrı hatırlanır.
const soundKey = (tv) => (tv ? 'rootville_sound_tv' : 'rootville_sound');
export function loadSound(tv) {
  audio.muted = (localStorage.getItem(soundKey(tv)) || (tv ? 'on' : 'off')) === 'off';
}
export function saveSound(tv, on) {
  localStorage.setItem(soundKey(tv), on ? 'on' : 'off');
}

function ensureAudio() {
  if (!audio.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio.ctx = new AC();
  }
  if (audio.ctx.state === 'suspended') {
    audio.ctx.resume().catch(() => {});
  }
  return audio.ctx;
}

export function playClick() {
  if (audio.muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(680, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.055);
  g.gain.setValueAtTime(0.09, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.065);
}

export function playStart() {
  if (audio.muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [
    { f: 220, t: 0.0, d: 0.16, v: 0.16 },
    { f: 220, t: 0.18, d: 0.16, v: 0.16 },
    { f: 220, t: 0.36, d: 0.16, v: 0.16 },
    { f: 207.65, t: 0.56, d: 0.65, v: 0.2 }
  ];
  notes.forEach((n) => {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now + n.t);
    osc.frequency.setValueAtTime(n.f, now + n.t);
    g.gain.setValueAtTime(0.001, now + n.t);
    g.gain.linearRampToValueAtTime(n.v, now + n.t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
    osc.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    osc.start(now + n.t);
    osc.stop(now + n.t + n.d + 0.02);
  });
}

export function playRooster() {
  if (audio.muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const parts = [
    { f1: 520, f2: 740, t: 0.0, d: 0.13 },
    { f1: 680, f2: 920, t: 0.14, d: 0.11 },
    { f1: 880, f2: 640, t: 0.27, d: 0.42 }
  ];
  parts.forEach((p) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(p.f1, now + p.t);
    osc.frequency.exponentialRampToValueAtTime(p.f2, now + p.t + p.d);
    g.gain.setValueAtTime(0.001, now + p.t);
    g.gain.linearRampToValueAtTime(0.14, now + p.t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + p.t + p.d);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + p.t);
    osc.stop(now + p.t + p.d + 0.02);
  });
}

export function playEject() {
  if (audio.muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(95, now + 0.45);
  g.gain.setValueAtTime(0.1, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.5);
}

export function playApplauseAndFanfare() {
  if (audio.muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Kısa zafer fanfarı
  const fanfare = [523.25, 659.25, 783.99, 1046.5];
  fanfare.forEach((f, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, now + i * 0.11);
    g.gain.setValueAtTime(0.001, now + i * 0.11);
    g.gain.linearRampToValueAtTime(0.08, now + i * 0.11 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.45);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + i * 0.11);
    osc.stop(now + i * 0.11 + 0.5);
  });

  // Alkış (filtrelenmiş noise patlamaları)
  const bufferSize = ctx.sampleRate * 0.08;
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;

  for (let c = 0; c < 12; c++) {
    const t = now + 0.15 + c * 0.14 + Math.random() * 0.05;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100 + Math.random() * 700, t);
    filter.Q.setValueAtTime(1.2, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.08);
  }
}

function playAmbientChord() {
  if (audio.muted || !audio.musicPlaying) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const chords = [
    [130.81, 196.00, 246.94, 329.63], // Cmaj7
    [110.00, 164.81, 220.00, 261.63], // Am7
    [146.83, 220.00, 261.63, 329.63], // Dm7
    [98.00, 146.83, 196.00, 246.94]   // G6
  ];
  const notes = chords[audio.chordIdx % chords.length];
  audio.chordIdx += 1;
  const now = ctx.currentTime;

  notes.forEach((freq) => {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sine';
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.022, now + 1.2);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);
    osc.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 4.6);
  });
}

export function startMenuMusic() {
  if (audio.muted || audio.musicPlaying) return;
  ensureAudio();
  audio.musicPlaying = true;
  playAmbientChord();
  audio.musicTimer = setInterval(playAmbientChord, 3800);
}

export function stopMenuMusic() {
  audio.musicPlaying = false;
  if (audio.musicTimer) {
    clearInterval(audio.musicTimer);
    audio.musicTimer = null;
  }
}
