// Drawing only: the world's state and the current screen in, pixels
// out. The 1280x720 playfield is scaled to fit the window and
// centred, the margin filled with the backdrop colour. A rainy Seoul
// street at night: a moon, dark buildings with lit windows, wet
// pavement, a glowing paper lantern, blue puddles, gold stars.
// Flat shapes and canvas text for the HUD and the panels.
import { FIELD, FONT, LIVES, PALETTE } from './config.js';
import { KIND_FIREFLY, KIND_STAR } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/** The panel's width; its height grows with its lines. */
const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };
const LIFE_SIZE = 22;
const LIFE_GAP = 8;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const levelLabel = cachedLabel('LEVEL ');
  const finalLabel = cachedLabel('SCORE ');
  const bestLabel = cachedLabel('BEST ');
  const distanceLabel = cachedLabel('');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawSky() {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Moon, half-hidden by cloud.
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(1120, 90, 38, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.skyTop;
    context.beginPath();
    context.arc(1134, 80, 32, 0, Math.PI * 2);
    context.fill();
    // Dark buildings with a few lit windows, far behind the street.
    context.fillStyle = PALETTE.building;
    const blocks = [40, 210, 420, 640, 880, 1060];
    const heights = [300, 380, 260, 420, 320, 360];
    for (let index = 0; index < blocks.length; index += 1) {
      context.fillRect(blocks[index], FIELD.groundY - heights[index], 150, heights[index]);
    }
    context.fillStyle = PALETTE.buildingLit;
    for (let index = 0; index < 26; index += 1) {
      const bx = blocks[index % blocks.length] + 18 + ((index * 47) % 110);
      const by = FIELD.groundY - heights[index % blocks.length] + 24 + ((index * 31) % 200);
      context.fillRect(bx, by, 12, 16);
    }
  }

  function drawRain(state) {
    context.strokeStyle = PALETTE.rain;
    context.lineWidth = 1;
    context.beginPath();
    for (const drop of state.rain) {
      context.moveTo(drop.x, drop.y);
      context.lineTo(drop.x - 4, drop.y + 12);
    }
    context.stroke();
  }

  function drawLantern(player) {
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    // The blink is time-based, so it stays in sync with the fixed-step loop.
    if (player.invulnerable !== 0 && Math.floor(player.invulnerable * 10) % 2 === 0) return;
    const cx = player.x + player.width / 2;
    const cy = player.y + player.height / 2;
    context.save();
    context.translate(cx, cy);
    // Warm glow.
    context.fillStyle = 'rgba(255,179,71,0.28)';
    context.beginPath();
    context.arc(0, 0, 52, 0, Math.PI * 2);
    context.fill();
    // Paper body.
    context.fillStyle = PALETTE.lantern;
    context.beginPath();
    context.ellipse(0, 0, 24, 30, 0, 0, Math.PI * 2);
    context.fill();
    // Magenta caps, top and bottom.
    context.fillStyle = PALETTE.lanternDeep;
    context.fillRect(-24, -34, 48, 9);
    context.fillRect(-24, 25, 48, 9);
    // Face.
    context.fillStyle = PALETTE.lanternFace;
    context.fillRect(-9, -8, 18, 16);
    context.fillStyle = '#ffffff';
    context.fillRect(-6, -5, 4, 4);
    context.fillRect(3, -5, 4, 4);
    // Little string on top.
    context.strokeStyle = PALETTE.lantern;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(0, -34);
    context.quadraticCurveTo(14, -44, 0, -52);
    context.stroke();
    context.restore();
  }

  function drawField(state) {
    drawSky();
    drawRain(state);
    // Wet pavement.
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.groundLine;
    context.fillRect(0, FIELD.groundY, FIELD.width, 4);
    // Moonlight reflection on the wet ground.
    context.fillStyle = 'rgba(255,233,168,0.10)';
    context.fillRect(1060, FIELD.groundY + 4, 120, FIELD.height - FIELD.groundY - 4);

    for (let index = 0; index < state.items.length; index += 1) {
      const item = state.items[index];
      if (!item.active) continue;
      if (item.kind === KIND_STAR) {
        context.fillStyle = PALETTE.star;
        context.font = '30px sans-serif';
        context.textAlign = 'center';
        context.fillText('✦', item.x + item.width / 2, item.y + item.height);
      } else if (item.kind === KIND_FIREFLY) {
        context.fillStyle = 'rgba(255,215,0,0.35)';
        context.beginPath();
        context.arc(item.x + item.width / 2, item.y + item.height / 2, 26, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = PALETTE.firefly;
        context.beginPath();
        context.arc(item.x + item.width / 2, item.y + item.height / 2, 10, 0, Math.PI * 2);
        context.fill();
      } else {
        context.fillStyle = PALETTE.puddle;
        context.beginPath();
        context.ellipse(item.x + item.width / 2, FIELD.groundY, item.width, item.height * 0.4, 0, Math.PI, 0);
        context.fill();
        context.fillStyle = PALETTE.puddleLight;
        context.beginPath();
        context.ellipse(item.x + item.width / 2, FIELD.groundY - 4, item.width * 0.35, 7, 0, Math.PI, 0);
        context.fill();
      }
    }
    drawLantern(state.player);
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(levelLabel(state.level), 24, 18, 28, PALETTE.text, 'left');
    text(scoreLabel(state.score), FIELD.width / 2, 18, 30, PALETTE.text, 'center');
    text(distanceLabel(`${Math.floor(state.distance)}m  ✦ ${state.stars}`), FIELD.width / 2, 54, 20, PALETTE.muted, 'center');
    const firstLife = FIELD.width - 24 - LIVES * (LIFE_SIZE + LIFE_GAP) + LIFE_GAP;
    text('LIVES', firstLife - 12, 18, 28, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      context.fillStyle = life < state.lives ? PALETTE.lantern : PALETTE.ground;
      context.beginPath();
      context.ellipse(firstLife + life * (LIFE_SIZE + LIFE_GAP) + LIFE_SIZE / 2, 34, LIFE_SIZE / 2, LIFE_SIZE / 2 + 3, 0, 0, Math.PI * 2);
      context.fill();
    }
    if (state.combo > 1) {
      text(`COMBO x${state.combo}`, FIELD.width - 24, 56, 22, PALETTE.star, 'right');
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 48, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 40, 24, PALETTE.star, 'center');
  }

  const TITLE_LINES = [
    'A little lantern hops home through the rain.',
    'Jump the puddles. Catch the stars. Mind the combo.',
    'SPACE / ↑ / click to jump — twice in the air.',
    'P to pause.  Survive 8 levels until dawn to win.',
    '',
  ];
  const PAUSED_LINES = ['The rain will wait for you.'];
  const OVER_LINES = ['', '', ''];
  const WIN_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('🏮 LANTERN HOP', TITLE_LINES, 'Press Space or click to start');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      OVER_LINES[2] = state.deathReason;
      drawPanel('Game over', OVER_LINES, 'Press Space or click to play again');
    } else if (screen === SCREEN_WIN) {
      WIN_LINES[0] = finalLabel(state.score);
      WIN_LINES[1] = bestLabel(best);
      WIN_LINES[2] = 'Dawn breaks — the lantern made it home!';
      drawPanel('☀ You win!', WIN_LINES, 'Press Space or click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
