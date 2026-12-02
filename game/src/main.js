// Lantern Hop — the entry point: the loop and the state machine.
// States: menu -> playing <-> paused -> gameover / win, with R (or a
// click on the end screens) restarting instantly into a fresh run.
// Screenshot modes (?shot=...) freeze the world and paint one composed
// frame instead of running the loop.

import { CONFIG } from './config.js';
import { Input } from './input.js';
import { freshSeed, makeRng } from './random.js';
import { drawGame, drawMenu } from './render.js';
import { buildShotWorld, getShotQuery } from './shots.js';
import { SoundFX } from './sound.js';
import { World } from './world.js';

export function boot() {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Keep the canvas 16:9 and as large as the window allows, letterboxed
  // on any other shape. The drawing buffer stays 1280x720.
  function fit() {
    const scale = Math.min(window.innerWidth / CONFIG.width, window.innerHeight / CONFIG.height);
    canvas.style.width = `${Math.floor(CONFIG.width * scale)}px`;
    canvas.style.height = `${Math.floor(CONFIG.height * scale)}px`;
  }
  window.addEventListener('resize', fit);
  fit();

  // Leaving the tab mid-run pauses the game, so the lantern never
  // dies while nobody is looking.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'playing' && !shotFrame) {
      state = 'paused';
    }
  });

  const input = new Input(canvas);
  const sound = new SoundFX();
  let state = 'menu';
  let world = new World(makeRng(freshSeed()));
  let bestScore = 0;

  // A screenshot mode replaces the live game with a frozen frame.
  const shot = getShotQuery();
  let shotFrame = null;
  if (shot) {
    shotFrame = buildShotWorld(shot.mode, shot.seed);
    state = shotFrame.state;
    world = shotFrame.world;
  }

  function startRun() {
    world = new World(makeRng(freshSeed()));
    state = 'playing';
    input.clearQueues();
    sound.ensure();
    sound.click();
  }

  function finishRun(won) {
    bestScore = Math.max(bestScore, world.score);
    state = won ? 'win' : 'gameover';
    if (won) sound.win();
    else sound.gameOver();
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const time = now / 1000;

    if (!shotFrame) {
      if (input.consumeMute()) sound.toggleMute();
      if (state === 'menu') {
        if (input.consumeAny()) startRun();
      } else if (state === 'playing') {
        if (input.consumePause()) {
          state = 'paused';
          sound.click();
        } else if (input.consumeRestart()) {
          startRun();
        } else {
          world.update(dt, input, sound);
          if (world.over) finishRun(false);
          else if (world.won) finishRun(true);
        }
      } else if (state === 'paused') {
        if (input.consumePause()) {
          state = 'playing';
          input.clearQueues();
          sound.click();
        } else if (input.consumeRestart()) {
          startRun();
        }
      } else if (state === 'gameover' || state === 'win') {
        if (input.consumeRestart() || input.consumeAny()) startRun();
      }
    }

    // Paint: the menu has its own scene; every other state goes
    // through the shared frame painter.
    if (shotFrame) {
      if (state === 'menu') drawMenu(ctx, world, shotFrame.time);
      else drawGame(ctx, world, state, shotFrame.time);
    } else if (state === 'menu') {
      drawMenu(ctx, world, time);
    } else {
      drawGame(ctx, world, state, time);
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// In a browser this module boots itself; in Node (a parse check, the
// dossier build) importing it must not touch the document.
if (typeof document !== 'undefined') {
  boot();
}
