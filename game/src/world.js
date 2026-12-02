// Lantern Hop — the world: the lantern, the puddles, the stars, the
// fireflies, the waves and the score. The world knows nothing about the
// canvas or the keyboard; it takes a tick (dt) and the input's jump
// presses, and tells the renderer what to draw.

import { CONFIG, waveParams } from './config.js';
import { chance, int, range } from './random.js';

export class World {
  constructor(rng) {
    this.rng = rng;
    this.reset();
  }

  reset() {
    // The lantern: x is fixed (the street scrolls under it), y is the
    // centre of the glowing body, vy its vertical speed.
    this.player = {
      x: CONFIG.playerX,
      y: CONFIG.groundY - CONFIG.playerRadius,
      vy: 0,
      jumpsUsed: 0,
      onGround: true,
      invincibleUntil: 0,
      tilt: 0,
    };
    this.puddles = [];
    this.stars = [];
    this.fireflies = [];
    this.rain = [];
    for (let i = 0; i < CONFIG.rainDrops; i++) {
      this.rain.push(this.newDrop(true));
    }
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.bestCombo = 1;
    this.lives = CONFIG.maxLives;
    this.wave = 1;
    this.elapsed = 0;
    this.distance = 0;
    this.over = false;
    this.won = false;
    this.flash = 0;
    this.puddleTimer = 1.1;
    this.starTimer = 0.7;
    this.fireflyTimer = CONFIG.fireflyEverySeconds;
    this.starsCaught = 0;
    this.puddlesCleared = 0;
  }

  newDrop(anywhere) {
    return {
      x: range(this.rng, 0, CONFIG.width),
      y: anywhere ? range(this.rng, 0, CONFIG.height) : range(this.rng, -40, -10),
      len: range(this.rng, 10, 26),
      speed: range(this.rng, 620, 980),
      drift: range(this.rng, -40, -10),
    };
  }

  // One tick: move the player, scroll the street, spawn things, and
  // resolve every collision. `sound` may be null (screenshots).
  update(dt, input, sound) {
    if (this.over || this.won) return;
    const params = waveParams(this.wave);
    this.elapsed += dt;
    this.distance += params.speed * dt;
    this.flash = Math.max(0, this.flash - dt);

    // The wave follows the clock: a new wave every 15 seconds, eight
    // waves until dawn at 120 seconds.
    const wave = Math.min(CONFIG.totalWaves, Math.floor(this.elapsed / CONFIG.waveDuration) + 1);
    if (wave !== this.wave) {
      this.wave = wave;
      if (sound) sound.wave();
    }
    if (this.elapsed >= CONFIG.gameDuration) {
      this.won = true;
      return;
    }

    // Combo fades when the player stops catching stars.
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    this.updatePlayer(dt, input, sound);
    this.updateRain(dt);
    this.spawn(dt, params);
    this.moveEntities(dt, params.speed);
    this.collide(sound);
  }

  updatePlayer(dt, input, sound) {
    const p = this.player;
    if (input && input.consumeJump()) {
      if (p.onGround) {
        p.vy = CONFIG.jumpVelocity;
        p.jumpsUsed = 1;
        p.onGround = false;
        if (sound) sound.jump();
      } else if (p.jumpsUsed < 2) {
        p.vy = CONFIG.doubleJumpVelocity;
        p.jumpsUsed = 2;
        if (sound) sound.doubleJump();
      }
    }
    p.vy += CONFIG.gravity * dt;
    p.y += p.vy * dt;
    const restY = CONFIG.groundY - CONFIG.playerRadius;
    if (p.y >= restY) {
      p.y = restY;
      p.vy = 0;
      p.onGround = true;
      p.jumpsUsed = 0;
    } else {
      p.onGround = false;
    }
    // Lean into the jump, level out on the way down: the lantern reads
    // as flying, not sliding.
    const targetTilt = p.onGround ? 0 : Math.max(-0.22, Math.min(0.28, p.vy * 0.00028));
    p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 10);
  }

  updateRain(dt) {
    for (const drop of this.rain) {
      drop.y += drop.speed * dt;
      drop.x += drop.drift * dt;
      if (drop.y > CONFIG.height + 30) {
        const fresh = this.newDrop(false);
        drop.x = fresh.x;
        drop.y = fresh.y;
        drop.len = fresh.len;
        drop.speed = fresh.speed;
        drop.drift = fresh.drift;
      }
      if (drop.x < -20) drop.x = CONFIG.width + 10;
    }
  }

  spawn(dt, params) {
    this.puddleTimer -= dt;
    if (this.puddleTimer <= 0) {
      const width = range(this.rng, CONFIG.puddleMinWidth, CONFIG.puddleMaxWidth);
      this.puddles.push({ x: CONFIG.width + 60, w: width });
      this.puddleTimer = range(this.rng, params.puddleGapMin, params.puddleGapMax) / params.speed;
    }
    this.starTimer -= dt;
    if (this.starTimer <= 0) {
      this.spawnStarArc();
      this.starTimer = params.starEverySeconds;
    }
    this.fireflyTimer -= dt;
    if (this.fireflyTimer <= 0) {
      this.fireflies.push({
        x: CONFIG.width + 40,
        y: range(this.rng, 120, 420),
        phase: range(this.rng, 0, Math.PI * 2),
      });
      this.fireflyTimer = CONFIG.fireflyEverySeconds * range(this.rng, 0.8, 1.4);
    }
  }

  // Stars arrive in a little arc, low enough to grab on one jump, high
  // enough that the top one wants the double jump.
  spawnStarArc() {
    const count = int(this.rng, CONFIG.starArcMin, CONFIG.starArcMax);
    const baseX = CONFIG.width + 60;
    const topY = range(this.rng, 300, 430);
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      this.stars.push({
        x: baseX + i * 52,
        y: topY + Math.sin(t * Math.PI) * 46,
        baseY: topY + Math.sin(t * Math.PI) * 46,
        phase: range(this.rng, 0, Math.PI * 2),
        r: 17,
      });
    }
  }

  moveEntities(dt, speed) {
    for (const puddle of this.puddles) puddle.x -= speed * dt;
    for (const star of this.stars) star.x -= speed * dt;
    for (const fly of this.fireflies) fly.x -= speed * 0.85 * dt;
    this.puddles = this.puddles.filter((p) => p.x + p.w > -80);
    this.stars = this.stars.filter((s) => s.x > -60);
    this.fireflies = this.fireflies.filter((f) => f.x > -60);
  }

  collide(sound) {
    const p = this.player;
    const feetY = p.y + CONFIG.playerRadius;
    const invincible = this.elapsed < p.invincibleUntil;

    // Puddles: the lantern is hurt only while its feet are down in the
    // water. Jumping clean over one counts as cleared.
    for (const puddle of this.puddles) {
      const overIt = p.x > puddle.x - 6 && p.x < puddle.x + puddle.w + 6;
      if (overIt && feetY > CONFIG.groundY - 4) {
        if (!puddle.counted && !invincible) {
          puddle.counted = true;
          this.lives -= 1;
          this.combo = 1;
          this.comboTimer = 0;
          this.flash = 0.35;
          p.invincibleUntil = this.elapsed + CONFIG.invincibleSeconds;
          if (sound) sound.hurt();
          if (this.lives <= 0) {
            this.over = true;
            return;
          }
        }
      } else if (!overIt && p.x > puddle.x + puddle.w + 6 && !puddle.counted) {
        puddle.counted = true;
        this.puddlesCleared += 1;
        if (sound) sound.splash();
      }
    }

    // Stars: catch with the lantern's glow.
    for (const star of this.stars) {
      if (star.taken) continue;
      const dx = star.x - p.x;
      const dy = star.y - p.y;
      const reach = CONFIG.playerRadius + star.r + 6;
      if (dx * dx + dy * dy < reach * reach) {
        star.taken = true;
        this.starsCaught += 1;
        this.score += CONFIG.starScore * this.combo;
        this.combo = Math.min(CONFIG.maxCombo, this.combo + 1);
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.comboTimer = CONFIG.comboWindow;
        if (sound) sound.star(this.combo);
      }
    }
    this.stars = this.stars.filter((s) => !s.taken);

    // Fireflies: a fat bonus, and they keep the combo alive.
    for (const fly of this.fireflies) {
      if (fly.taken) continue;
      const dx = fly.x - p.x;
      const dy = fly.y - p.y;
      const reach = CONFIG.playerRadius + 26;
      if (dx * dx + dy * dy < reach * reach) {
        fly.taken = true;
        this.score += CONFIG.fireflyScore;
        this.comboTimer = CONFIG.comboWindow;
        if (sound) sound.firefly();
      }
    }
    this.fireflies = this.fireflies.filter((f) => !f.taken);
  }

  // Seconds left until dawn, for the HUD.
  secondsToDawn() {
    return Math.max(0, CONFIG.gameDuration - this.elapsed);
  }

  // Is the lantern flashing after a splash? The renderer blinks it.
  isInvincible() {
    return this.elapsed < this.player.invincibleUntil;
  }

  // 0..1: how far through the night the run is.
  dawnProgress() {
    return Math.min(1, this.elapsed / CONFIG.gameDuration);
  }
}
