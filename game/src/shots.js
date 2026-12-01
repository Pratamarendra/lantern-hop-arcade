// The screenshot scenes behind ?shot=start|play|end. Each one plays
// the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot (jump when a puddle is close
// ahead, or when a star is just above), so the frame is what a short
// game really looks like and the same seed always gives the same
// frame. The play scene's pilot looks far ahead and keeps all its
// lives; the end scene's looks only a moment ahead, so it is caught
// out once the puddles speed up, as a hurried player is.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, KIND_PUDDLE, KIND_STAR } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 20;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Jump when the nearest puddle will reach the lantern in under this many seconds. */
const HORIZON_PLAY = 0.85;
const HORIZON_END = 0.45;

/** Steer one step: 1 means jump this step, 0 means stay on the ground. */
function autopilot(state, horizon) {
  const player = state.player;
  const front = player.x + player.width;
  let nearestPuddle = Infinity;
  let nearestStar = Infinity;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active) continue;
    const gap = item.x - front;
    if (gap < 0) continue;
    if (item.kind === KIND_PUDDLE) {
      const time = gap / item.speed;
      if (time < nearestPuddle) nearestPuddle = time;
    }
    if (item.kind === KIND_STAR && gap < nearestStar) nearestStar = gap;
  }
  const onGround = player.y >= FIELD.groundY - player.height;
  // Jump early for a close puddle; a later one can wait for the arc.
  if (nearestPuddle < horizon && onGround) return 1;
  // Second jump in the air: stay up while the puddle slides under.
  if (!onGround && player.jumps < 2 && player.vy > 200 && nearestPuddle < 0.45) return 1;
  if (nearestStar < 90 && onGround && nearestPuddle > 1.4) return 1;
  return 0;
}

/**
 * Set `world` to the named scene (start, play or end; any other name
 * is start) and return the screen to draw over it and the best score
 * to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    const jumps = autopilot(world.state, horizon);
    if (world.step(STEP, jumps, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
