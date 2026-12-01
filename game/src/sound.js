// Tiny sounds, made with the Web Audio oscillator — no audio files
// to load, so the game stays a handful of static files. The audio
// context is created on the first user gesture; until then every call
// is a silent no-op, which also keeps the screenshot scenes quiet.

let context = null;
let muted = false;

function ensureContext() {
  if (context !== null) return context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  } catch {
    context = null;
  }
  return context;
}

function beep(frequency, seconds, type, volume) {
  const audio = ensureContext();
  if (audio === null || muted) return;
  if (audio.state === 'suspended') audio.resume();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + seconds);
}

export function unlockSound() {
  ensureContext();
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

export function playJump() {
  beep(420, 0.12, 'sine', 0.12);
}

export function playStar(combo) {
  // Higher combo, higher pitch: the streak is audible, not just visible.
  beep(660 + Math.min(combo, 10) * 30, 0.14, 'triangle', 0.14);
}

export function playFirefly() {
  beep(880, 0.12, 'triangle', 0.16);
  setTimeout(() => beep(1320, 0.18, 'triangle', 0.14), 90);
}

export function playHit() {
  beep(140, 0.25, 'sawtooth', 0.16);
}

export function playLevel() {
  beep(520, 0.1, 'sine', 0.12);
  setTimeout(() => beep(780, 0.16, 'sine', 0.12), 100);
}

export function playWin() {
  [523, 659, 784, 1047].forEach((frequency, index) => {
    setTimeout(() => beep(frequency, 0.22, 'triangle', 0.15), index * 130);
  });
}
