// The game's rules and state, with no drawing and no browser in it:
// the lantern, its jumps, the puddles it must clear, the stars and
// fireflies it catches, the combo, the score, the lives and the
// levels. step() advances one fixed step and returns what happened
// as bit flags, so the caller can react without the world knowing
// about screens or sound. Nothing here allocates after createWorld
// returns.
import {
  DISTANCE,
  FIELD,
  FIREFLY,
  LANTERN,
  LEVEL,
  LIVES,
  POOL_SIZE,
  PUDDLE,
  RAIN_COUNT,
  STAR,
} from './config.js';

export const KIND_PUDDLE = 0;
export const KIND_STAR = 1;
export const KIND_FIREFLY = 2;

export const EVENT_HIT = 1;
export const EVENT_STAR = 2;
export const EVENT_FIREFLY = 4;
export const EVENT_OVER = 8;
export const EVENT_WIN = 16;
export const EVENT_LEVEL = 32;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = {
    x: LANTERN.x,
    y: FIELD.groundY - LANTERN.height,
    width: LANTERN.width,
    height: LANTERN.height,
    vy: 0,
    jumps: 0,
    invulnerable: 0,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_PUDDLE, x: 0, y: 0, width: 0, height: 0, speed: 0 });
  }
  const rain = [];
  for (let index = 0; index < RAIN_COUNT; index += 1) {
    rain.push({ x: random() * FIELD.width, y: random() * FIELD.height, speed: 420 + random() * 260 });
  }
  const state = {
    player,
    items,
    rain,
    score: 0,
    bonus: 0,
    distance: 0,
    stars: 0,
    combo: 0,
    lives: LIVES,
    level: 1,
    elapsed: 0,
    puddleTimer: 0,
    starTimer: 0,
    fireflyTimer: 0,
    deathReason: '',
  };

  function onGround() {
    return player.y >= FIELD.groundY - LANTERN.height;
  }

  function reset() {
    player.y = FIELD.groundY - LANTERN.height;
    player.vy = 0;
    player.jumps = 0;
    player.invulnerable = 0;
    for (const item of items) item.active = false;
    state.score = 0;
    state.bonus = 0;
    state.distance = 0;
    state.stars = 0;
    state.combo = 0;
    state.lives = LIVES;
    state.level = 1;
    state.elapsed = 0;
    state.puddleTimer = PUDDLE.interval;
    state.starTimer = STAR.interval;
    state.fireflyTimer = FIREFLY.interval;
    state.deathReason = '';
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function scrollSpeed() {
    return PUDDLE.speed + PUDDLE.speedPerLevel * (state.level - 1);
  }

  function spawnPuddle() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_PUDDLE;
    item.width = PUDDLE.minWidth + random() * (PUDDLE.maxWidth - PUDDLE.minWidth);
    item.height = PUDDLE.height;
    item.x = FIELD.width + 20;
    item.y = FIELD.groundY - item.height;
    item.speed = scrollSpeed() + random() * 40;
  }

  function spawnStar() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_STAR;
    item.width = STAR.size;
    item.height = STAR.size;
    item.x = FIELD.width + 20;
    // Stars float at the heights a jump can reach: low, mid or high.
    item.y = FIELD.groundY - 90 - random() * 220;
    item.speed = scrollSpeed();
  }

  function spawnFirefly() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_FIREFLY;
    item.width = FIREFLY.size;
    item.height = FIREFLY.size;
    item.x = FIELD.width + 20;
    item.y = FIELD.groundY - 160 - random() * 180;
    item.speed = scrollSpeed() * 0.85;
  }

  function puddleInterval() {
    return Math.max(PUDDLE.minInterval, PUDDLE.interval * PUDDLE.intervalScale ** (state.level - 1));
  }

  /** Spend one jump press: a first jump from the ground, or one more jump in the air.
   *  Returns false when the airtime jump budget is already spent. */
  function jump() {
    if (player.jumps >= LANTERN.maxJumps) return false;
    player.vy = player.jumps === 0 ? -LANTERN.jumpSpeed : -LANTERN.doubleJumpSpeed;
    player.jumps += 1;
    return true;
  }

  /**
   * One fixed step. `jumps` is how many jump presses happened this
   * frame. With `harmless` set (the title screen's backdrop) things
   * drift by but nothing touches the lantern and nothing scores.
   */
  function step(dt, jumps, harmless) {
    let events = 0;
    state.elapsed += dt;
    const level = Math.min(LEVEL.max, 1 + Math.floor(state.elapsed / LEVEL.seconds));
    if (level !== state.level) {
      state.level = level;
      events |= EVENT_LEVEL;
    }
    // Dawn breaks at the end of the last level: surviving that long wins.
    if (state.elapsed >= LEVEL.max * LEVEL.seconds && !harmless) {
      events |= EVENT_WIN;
      return events;
    }

    for (let press = 0; press < jumps; press += 1) jump();

    player.vy += LANTERN.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= FIELD.groundY - LANTERN.height) {
      player.y = FIELD.groundY - LANTERN.height;
      player.vy = 0;
      player.jumps = 0;
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    for (const drop of rain) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * dt * 0.12;
      if (drop.y > FIELD.height) {
        drop.y = -12;
        drop.x = random() * (FIELD.width + 80);
      }
    }

    if (!harmless) {
      state.distance += (DISTANCE.metresPerSecond + DISTANCE.perLevel * (state.level - 1)) * dt;
      state.score = Math.floor(state.distance) + state.stars * STAR.points + state.bonus;
    }

    state.puddleTimer -= dt;
    if (state.puddleTimer <= 0) {
      spawnPuddle();
      state.puddleTimer += puddleInterval();
    }
    state.starTimer -= dt;
    if (state.starTimer <= 0) {
      spawnStar();
      state.starTimer += STAR.interval + random() * STAR.intervalJitter;
    }
    state.fireflyTimer -= dt;
    if (state.fireflyTimer <= 0) {
      spawnFirefly();
      state.fireflyTimer += FIREFLY.interval;
    }

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.x -= item.speed * dt;
      if (item.x + item.width < -20) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      // Puddles are shallow: only their top 12 px can splash the
      // lantern, so a jump that is almost down still clears them.
      const box =
        item.kind === KIND_PUDDLE
          ? { x: item.x, y: FIELD.groundY - 12, width: item.width, height: 12 }
          : item;
      if (!overlaps(box, player)) continue;
      if (item.kind === KIND_STAR) {
        item.active = false;
        state.stars += 1;
        state.combo = Math.min(STAR.comboMax, state.combo + 1);
        state.bonus += state.combo * STAR.comboStep;
        events |= EVENT_STAR;
      } else if (item.kind === KIND_FIREFLY) {
        item.active = false;
        state.bonus += FIREFLY.points;
        events |= EVENT_FIREFLY;
      } else if (player.invulnerable === 0) {
        item.active = false;
        state.lives -= 1;
        state.combo = 0;
        player.invulnerable = LANTERN.invulnerable;
        state.deathReason = 'You splashed into a puddle!';
        events |= EVENT_HIT;
        if (state.lives === 0) {
          events |= EVENT_OVER;
          break;
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, jump, onGround };
}
