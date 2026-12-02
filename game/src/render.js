// Lantern Hop — everything the eye sees, drawn on one canvas.
// The night street is painted in layers: sky and moon, two rows of
// buildings with lit windows and neon signs, the wet street with its
// reflections, then the rain, the puddles, the stars, the fireflies and
// the lantern itself. The HUD and the menu / pause / game-over screens
// are drawn on top. Nothing here loads a file: every sprite is code.

import { COLORS, CONFIG } from './config.js';
import { makeRng, range } from './random.js';

// The skyline is fixed: one seeded shuffle, so the street looks the
// same every run and every screenshot.
const skylineRng = makeRng(20261202);
function makeRow(count, minW, maxW, minH, maxH) {
  const row = [];
  let x = -40;
  for (let i = 0; i < count; i++) {
    const w = range(skylineRng, minW, maxW);
    const h = range(skylineRng, minH, maxH);
    const windows = [];
    const cols = Math.floor(w / 26);
    const rows = Math.floor(h / 34);
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (skylineRng() < 0.42) windows.push({ dx: 8 + c * 26, dy: 10 + r * 34 });
      }
    }
    row.push({ x, w, h, windows, neon: skylineRng() < 0.4 });
    x += w + range(skylineRng, 6, 26);
  }
  return row;
}
const FAR_ROW = makeRow(14, 60, 130, 90, 260);
const NEAR_ROW = makeRow(11, 80, 170, 150, 380);

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStarPath(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

// A small lantern icon, used for the lives counter and the menu.
export function drawLanternIcon(ctx, x, y, r, lit) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    ctx.shadowColor = COLORS.lanternBody;
    ctx.shadowBlur = r * 0.9;
  }
  const body = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  body.addColorStop(0, lit ? COLORS.lanternCore : '#3a3f5e');
  body.addColorStop(1, lit ? COLORS.lanternBody : '#232742');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.82, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = lit ? COLORS.lanternRim : '#171a2e';
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.82, r, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 0.95);
  ctx.lineTo(r * 0.5, -r * 0.95);
  ctx.stroke();
  ctx.restore();
}

function drawBackground(ctx, time) {
  const { width, height, groundY } = CONFIG;
  // Sky: a deep blue gradient, darker at the top.
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.55, COLORS.skyMid);
  sky.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, groundY + 2);

  // Moon, hazy behind thin cloud light.
  ctx.save();
  ctx.shadowColor = COLORS.moon;
  ctx.shadowBlur = 42;
  ctx.fillStyle = COLORS.moon;
  ctx.beginPath();
  ctx.arc(width - 170, 108, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(200, 210, 240, 0.16)';
  ctx.beginPath();
  ctx.arc(width - 188, 96, 12, 0, Math.PI * 2);
  ctx.arc(width - 152, 122, 9, 0, Math.PI * 2);
  ctx.fill();

  // Stars in the sky, twinkling slowly.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  for (let i = 0; i < 46; i++) {
    const sx = (i * 269) % width;
    const sy = (i * 137) % 210 + 12;
    const tw = 0.35 + 0.3 * Math.sin(time * 1.4 + i * 1.7);
    ctx.globalAlpha = tw;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Far buildings, then near ones, each with lit windows.
  for (const [row, color, baseY] of [
    [FAR_ROW, COLORS.buildingFar, groundY],
    [NEAR_ROW, COLORS.buildingNear, groundY],
  ]) {
    for (const b of row) {
      ctx.fillStyle = color;
      ctx.fillRect(b.x, baseY - b.h, b.w, b.h);
      ctx.fillStyle = COLORS.windowLit;
      for (const win of b.windows) {
        ctx.globalAlpha = 0.75;
        ctx.fillRect(b.x + win.dx, baseY - b.h + win.dy, 12, 16);
      }
      ctx.globalAlpha = 1;
      if (b.neon) {
        const neon = (b.x * 7) % 3 === 0 ? COLORS.neonPink : (b.x * 7) % 3 === 1 ? COLORS.neonTeal : COLORS.neonOrange;
        ctx.save();
        ctx.shadowColor = neon;
        ctx.shadowBlur = 16;
        ctx.fillStyle = neon;
        ctx.fillRect(b.x + b.w - 14, baseY - b.h + 18, 6, Math.min(64, b.h - 30));
        ctx.restore();
      }
    }
  }

  // The street: wet asphalt with a lighter kerb, and the moon's
  // reflection smeared across it.
  const street = ctx.createLinearGradient(0, groundY, 0, height);
  street.addColorStop(0, COLORS.streetWet);
  street.addColorStop(1, COLORS.street);
  ctx.fillStyle = street;
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = COLORS.curb;
  ctx.fillRect(0, groundY, width, 6);
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = COLORS.moon;
  ctx.beginPath();
  ctx.ellipse(width - 170, groundY + 42, 120, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Lane dashes scrolling with the world are drawn by the caller through
  // the world's distance; here a static centre line keeps the street
  // readable even on the menu.
  ctx.fillStyle = 'rgba(220, 225, 255, 0.16)';
  for (let x = 20; x < width; x += 90) {
    ctx.fillRect(x, groundY + 52, 44, 4);
  }
}

function drawRain(ctx, rain) {
  ctx.save();
  ctx.strokeStyle = 'rgba(180, 200, 255, 0.42)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const drop of rain) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x + drop.drift * 0.03, drop.y + drop.len);
  }
  ctx.stroke();
  ctx.restore();
}

function drawPuddles(ctx, puddles, time) {
  for (const puddle of puddles) {
    const cx = puddle.x + puddle.w / 2;
    const cy = CONFIG.groundY + 16;
    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, puddle.w / 2);
    grad.addColorStop(0, '#23356e');
    grad.addColorStop(1, COLORS.puddle);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, puddle.w / 2, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.puddleRim;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, puddle.w / 2, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Ripples: two rings breathing in and out.
    ctx.globalAlpha = 0.5;
    const ripple = (time * 0.9 + puddle.x * 0.01) % 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, (puddle.w / 2) * (0.35 + ripple * 0.6), 4 + ripple * 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawStars(ctx, stars, time) {
  for (const star of stars) {
    const bob = Math.sin(time * CONFIG.starBobSpeed + star.phase) * CONFIG.starBobPixels;
    const y = star.baseY + bob;
    ctx.save();
    ctx.shadowColor = COLORS.star;
    ctx.shadowBlur = 18;
    ctx.fillStyle = COLORS.star;
    drawStarPath(ctx, star.x, y, star.r, time * 0.6 + star.phase);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.starCore;
    drawStarPath(ctx, star.x, y, star.r * 0.55, time * 0.6 + star.phase);
    ctx.fill();
    ctx.restore();
  }
}

function drawFireflies(ctx, fireflies, time) {
  for (const fly of fireflies) {
    const pulse = 0.6 + 0.4 * Math.sin(time * 5 + fly.phase);
    const y = fly.y + Math.sin(time * 2 + fly.phase) * 10;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.shadowColor = COLORS.firefly;
    ctx.shadowBlur = 22;
    ctx.fillStyle = COLORS.firefly;
    ctx.beginPath();
    ctx.arc(fly.x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fffbe0';
    ctx.beginPath();
    ctx.arc(fly.x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPlayer(ctx, world, time) {
  const p = world.player;
  const r = CONFIG.playerRadius;
  // After a splash the lantern blinks while it is invincible.
  if (world.isInvincible() && Math.floor(time * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.tilt);
  // The glow that makes the lantern the warmest thing on the street.
  const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.6);
  glow.addColorStop(0, 'rgba(255, 179, 71, 0.5)');
  glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Paper body with ribs, a cap, a hanging ring and a tassel.
  ctx.shadowColor = COLORS.lanternBody;
  ctx.shadowBlur = 26;
  const body = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
  body.addColorStop(0, COLORS.lanternCore);
  body.addColorStop(0.7, COLORS.lanternBody);
  body.addColorStop(1, COLORS.lanternRim);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.84, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(224, 123, 46, 0.55)';
  ctx.lineWidth = 2;
  for (const off of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.ellipse(off * r, 0, r * 0.18, r * 0.94, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The little face: two eyes and a smile, always looking ahead.
  ctx.fillStyle = '#5b3410';
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.12, r * 0.09, 0, Math.PI * 2);
  ctx.arc(r * 0.28, -r * 0.12, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5b3410';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, r * 0.08, r * 0.3, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // Cap and ring on top, tassel swaying below.
  ctx.fillStyle = '#8a4b1d';
  roundRect(ctx, -r * 0.42, -r * 1.08, r * 0.84, r * 0.22, 4);
  ctx.fill();
  ctx.strokeStyle = '#c98a3f';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -r * 1.22, r * 0.16, Math.PI, 0);
  ctx.stroke();
  const sway = Math.sin(time * 6) * r * 0.12;
  ctx.strokeStyle = '#e07b2e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.98);
  ctx.lineTo(sway, r * 1.42);
  ctx.stroke();
  ctx.fillStyle = COLORS.lanternRim;
  ctx.beginPath();
  ctx.arc(sway, r * 1.48, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return `${m}:${String(rest).padStart(2, '0')}`;
}

function drawHUD(ctx, world) {
  const { width } = CONFIG;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  // Score, big and centred at the top: the first thing the eye finds.
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 8;
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillText(`SKOR ${world.score.toLocaleString('en-US')}`, width / 2, 16);
  ctx.shadowBlur = 0;
  // Under it, the countdown to dawn.
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(`FAJAR ${formatClock(world.secondsToDawn())}`, width / 2, 66);
  // Combo, when the streak is hot.
  if (world.combo > 1) {
    ctx.fillStyle = COLORS.star;
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(`COMBO x${world.combo}`, width / 2, 92);
  }
  // Lives, top-left, as little lanterns.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('NYAWA', 24, 22);
  for (let i = 0; i < CONFIG.maxLives; i++) {
    drawLanternIcon(ctx, 40 + i * 36, 58, 13, i < world.lives);
  }
  // Wave and the dawn bar, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}/${CONFIG.totalWaves}`, width - 24, 20);
  const barW = 190;
  const barX = width - 24 - barW;
  const barY = 56;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  roundRect(ctx, barX, barY, barW, 9, 4);
  ctx.fill();
  ctx.fillStyle = COLORS.dawn;
  roundRect(ctx, barX, barY, barW * world.dawnProgress(), 9, 4);
  ctx.fill();
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('MENUJU FAJAR', width - 24, 72);
  ctx.restore();
}

function dim(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 20, 0.62)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.restore();
}

function panel(ctx, title, lines, accent) {
  const { width, height } = CONFIG;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = accent || COLORS.text;
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText(title, width / 2, height / 2 - 110);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = '500 22px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, width / 2, height / 2 - 44 + i * 34);
  });
  ctx.restore();
}

export function drawMenu(ctx, world, time) {
  drawBackground(ctx, time);
  drawPuddles(ctx, world.puddles, time);
  drawStars(ctx, world.stars, time);
  drawFireflies(ctx, world.fireflies, time);
  drawRain(ctx, world.rain);
  drawPlayer(ctx, world, time);
  dim(ctx);
  const { width, height } = CONFIG;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = COLORS.lanternBody;
  ctx.shadowBlur = 34;
  ctx.fillStyle = COLORS.lanternCore;
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.fillText('LANTERN HOP', width / 2, height / 2 - 130);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = '500 24px system-ui, sans-serif';
  ctx.fillText('Lompat di jalan hujan Seoul — tangkap bintang, hindari genangan.', width / 2, height / 2 - 62);
  ctx.fillText('Bertahanlah sampai fajar: 120 detik, 8 wave, 3 nyawa.', width / 2, height / 2 - 28);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('SPASI / KLIK — lompat (2x untuk lompat ganda)      P — jeda      R — mulai lagi', width / 2, height / 2 + 34);
  const blink = 0.78 + 0.22 * Math.sin(time * 3.2);
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLORS.star;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText('TEKAN SPASI / KLIK UNTUK MULAI', width / 2, height / 2 + 96);
  ctx.restore();
}

export function drawPause(ctx) {
  dim(ctx);
  panel(ctx, 'JEDA', ['Istirahat sebentar — hujannya tetap turun.', 'P / KLIK — lanjut main      R — mulai dari awal'], COLORS.text);
}

export function drawGameOver(ctx, world) {
  dim(ctx);
  panel(ctx, 'GAME OVER', [
    `SKOR AKHIR  ${world.score.toLocaleString('en-US')}`,
    `Wave ${world.wave}  •  ${world.starsCaught} bintang  •  Combo terbaik x${world.bestCombo}`,
    'R / SPASI / KLIK — main lagi',
  ], COLORS.danger);
}

export function drawWin(ctx, world) {
  dim(ctx);
  panel(ctx, 'FAJAR TIBA!', [
    'Kamu bertahan semalaman sampai pagi.',
    `SKOR AKHIR  ${world.score.toLocaleString('en-US')}  •  ${world.starsCaught} bintang`,
    'R / SPASI / KLIK — main lagi',
  ], COLORS.dawn);
}

// One frame: background, entities, player, HUD, then the overlay for
// the current state. `time` is seconds; screenshot modes pass a fixed
// time so the frame is identical every time it is taken.
export function drawGame(ctx, world, state, time) {
  drawBackground(ctx, time);
  drawPuddles(ctx, world.puddles, time);
  drawStars(ctx, world.stars, time);
  drawFireflies(ctx, world.fireflies, time);
  drawRain(ctx, world.rain);
  drawPlayer(ctx, world, time);
  drawHUD(ctx, world);
  if (world.flash > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 70, 70, ${Math.min(0.28, world.flash)})`;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.restore();
  }
  if (state === 'menu') {
    // The menu paints its own scene; this frame is only a fallback.
  } else if (state === 'paused') {
    drawPause(ctx);
  } else if (state === 'gameover') {
    drawGameOver(ctx, world);
  } else if (state === 'win') {
    drawWin(ctx, world);
  }
}
