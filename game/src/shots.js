// Lantern Hop — deterministic screenshot modes.
// Open the game with ?shot=start, ?shot=play or ?shot=end (plus
// &seed=<number>) and it freezes on a composed frame of that state:
// the title screen, a run mid-flight, or the game-over screen with a
// final score. The same seed always builds the same frame, so the four
// screenshots in shots.json are reproducible renders of this code.

import { CONFIG } from './config.js';
import { makeRng, range } from './random.js';
import { World } from './world.js';

// The query of this page, or null when it asks for no screenshot mode.
export function getShotQuery() {
  if (typeof window === 'undefined' || !window.location) return null;
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot !== 'start' && shot !== 'play' && shot !== 'end') return null;
  const seed = Number(params.get('seed') || '1') || 1;
  return { mode: shot, seed };
}

// Put a few decorative things on the street for the title screen.
function decorate(world, rng) {
  world.puddles.push({ x: 640, w: 130 });
  world.puddles.push({ x: 1020, w: 90 });
  for (let i = 0; i < 3; i++) {
    world.stars.push({
      x: 560 + i * 56,
      y: 470 - Math.sin((i / 2) * Math.PI) * 40,
      baseY: 470 - Math.sin((i / 2) * Math.PI) * 40,
      phase: range(rng, 0, Math.PI * 2),
      r: 17,
    });
  }
  world.fireflies.push({ x: 880, y: 300, phase: 1.2 });
}

// Build the frozen world for one screenshot mode. The returned state
// is the game state the renderer should draw; the world never ticks
// in shot mode, so the frame is identical on every capture.
export function buildShotWorld(mode, seed) {
  const rng = makeRng(seed);
  const world = new World(rng);

  if (mode === 'start') {
    decorate(world, rng);
    return { state: 'menu', world, time: 1.6 };
  }

  if (mode === 'play') {
    // Mid-run, wave 3: the lantern is mid-jump over a puddle, a star
    // arc hangs above the next one, a firefly glows to the right.
    // A different seed shifts the arc and the firefly, so ?seed=7
    // gives the second play screenshot its own composition.
    world.elapsed = 37.2;
    world.wave = 3;
    world.score = 340;
    world.combo = 3;
    world.comboTimer = 2.0;
    world.bestCombo = 3;
    world.starsCaught = 12;
    world.lives = 3;
    world.player.y = CONFIG.groundY - CONFIG.playerRadius - 118;
    world.player.vy = -320;
    world.player.onGround = false;
    world.player.jumpsUsed = 1;
    world.player.tilt = -0.14;
    world.puddles.push({ x: 430, w: 150 });
    world.puddles.push({ x: 860, w: 110 });
    world.puddles.push({ x: 1180, w: 170 });
    const arcY = range(rng, 428, 472);
    for (let i = 0; i < 4; i++) {
      world.stars.push({
        x: 640 + i * 54,
        y: arcY - Math.sin((i / 3) * Math.PI) * 52,
        baseY: arcY - Math.sin((i / 3) * Math.PI) * 52,
        phase: range(rng, 0, Math.PI * 2),
        r: 17,
      });
    }
    world.stars.push({ x: 1010, y: 380, baseY: 380, phase: 0.7, r: 17 });
    world.fireflies.push({ x: 1120, y: range(rng, 240, 300), phase: 2.1 });
    return { state: 'playing', world, time: 2.4 };
  }

  // mode === 'end': the run ended on wave 5 with a final score.
  world.elapsed = 74.0;
  world.wave = 5;
  world.score = 1250;
  world.combo = 1;
  world.comboTimer = 0;
  world.bestCombo = 4;
  world.starsCaught = 41;
  world.lives = 0;
  world.over = true;
  world.puddles.push({ x: 520, w: 160 });
  world.puddles.push({ x: 980, w: 120 });
  world.stars.push({ x: 700, y: 420, baseY: 420, phase: 1.1, r: 17 });
  world.stars.push({ x: 756, y: 396, baseY: 396, phase: 2.2, r: 17 });
  return { state: 'gameover', world, time: 3.1 };
}
