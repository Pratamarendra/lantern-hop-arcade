// Lantern Hop — sound effects, synthesized with WebAudio.
// No audio files: every blip is an oscillator with a short envelope,
// built when the player first presses a key (browsers only allow audio
// after a gesture). If WebAudio is missing, every method quietly does
// nothing and the game stays silent instead of crashing.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  // Create (or wake) the audio context. Call from a user gesture.
  ensure() {
    try {
      if (!this.ctx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.22;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.22;
    return this.muted;
  }

  // One note: an oscillator that slides from `from` to `to` Hz over
  // `seconds`, fading out. Type picks the timbre.
  tone(from, to, seconds, type, volume) {
    if (!this.ctx || !this.master || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(30, from), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), now + seconds);
      gain.gain.setValueAtTime(volume || 0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // A note that cannot play is skipped, never fatal.
    }
  }

  // A quick rising chirp for the first jump.
  jump() {
    this.tone(320, 640, 0.14, 'sine', 0.5);
  }

  // A brighter chirp for the double jump, so the second press sounds
  // like it did something.
  doubleJump() {
    this.tone(480, 920, 0.16, 'triangle', 0.45);
  }

  // A star's ping climbs with the combo: the hotter the streak, the
  // higher the note, so the player hears the multiplier grow.
  star(combo) {
    const base = 660 + Math.min(combo, 5) * 90;
    this.tone(base, base * 1.5, 0.12, 'sine', 0.5);
  }

  // A firefly sparkles: two fast notes a fifth apart.
  firefly() {
    this.tone(880, 1320, 0.1, 'sine', 0.4);
    window.setTimeout(() => this.tone(1174, 1760, 0.12, 'sine', 0.35), 70);
  }

  // Landing in a puddle: a low thud with a splash of noise.
  hurt() {
    this.tone(220, 70, 0.28, 'sawtooth', 0.5);
  }

  // A new wave: a short two-note lift.
  wave() {
    this.tone(523, 523, 0.09, 'triangle', 0.4);
    window.setTimeout(() => this.tone(784, 784, 0.12, 'triangle', 0.4), 90);
  }

  // Dawn breaks: a little ascending arpeggio, the run is won.
  win() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((freq, i) => {
      window.setTimeout(() => this.tone(freq, freq, 0.22, 'triangle', 0.45), i * 130);
    });
  }

  // Game over: three notes falling down the scale.
  gameOver() {
    const notes = [392, 311, 233];
    notes.forEach((freq, i) => {
      window.setTimeout(() => this.tone(freq, freq * 0.94, 0.25, 'sawtooth', 0.35), i * 160);
    });
  }

  // A soft click for menus.
  click() {
    this.tone(700, 700, 0.05, 'square', 0.2);
  }

  // The splash of a near miss: a puddle the lantern just cleared.
  // Quiet on purpose — a reward for a good jump, not a punishment.
  splash() {
    this.tone(500, 240, 0.1, 'sine', 0.18);
  }
}
