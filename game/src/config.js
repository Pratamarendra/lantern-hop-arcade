// Lantern Hop — configuration.
// Every tunable number of the game lives here, so the loop, the world and
// the renderer all agree on one set of rules. Change a value here and the
// whole game follows: speeds, waves, scoring and the look of the night.

export const CONFIG = {
  // Logical canvas size. The page scales this to the window; the game
  // always thinks in these pixels.
  width: 1280,
  height: 720,

  // The street: the lantern runs along this line.
  groundY: 618,

  // Player physics (pixels and seconds).
  gravity: 2500,
  jumpVelocity: -980,
  doubleJumpVelocity: -880,
  playerX: 230,
  playerRadius: 34,

  // World scroll: the street moves left under the lantern.
  baseSpeed: 300,
  speedPerWave: 36,

  // Structure of a run: 8 waves of 15 seconds, dawn at 120 seconds.
  waveDuration: 15,
  totalWaves: 8,
  gameDuration: 120,

  // Lives and forgiveness.
  maxLives: 3,
  invincibleSeconds: 1.6,

  // Scoring: a star is worth 10 times the combo, a firefly a flat 50.
  starScore: 10,
  fireflyScore: 50,
  comboWindow: 2.5,
  maxCombo: 5,

  // Puddles: the thing to jump over.
  puddleMinWidth: 70,
  puddleMaxWidth: 170,
  puddleMinGap: 340,
  puddleMaxGap: 620,

  // Stars fly in little arcs of three to five.
  starArcMin: 3,
  starArcMax: 5,

  // A golden firefly shows up roughly once every 9 seconds.
  fireflyEverySeconds: 9,

  // Cosmetic rain: how many drops fall on screen at once.
  rainDrops: 130,

  // Stars bob gently while they float, so the eye can find them.
  starBobPixels: 6,
  starBobSpeed: 2.4,
};

// One wave's character: how fast the street scrolls, how close the
// puddles pack together, and how often stars appear. Later waves are
// faster, denser and richer, so the risk (and the score) climbs.
export function waveParams(wave) {
  const w = Math.max(1, Math.min(CONFIG.totalWaves, wave));
  return {
    wave: w,
    speed: CONFIG.baseSpeed + (w - 1) * CONFIG.speedPerWave,
    puddleGapMin: Math.max(230, CONFIG.puddleMinGap - (w - 1) * 26),
    puddleGapMax: Math.max(330, CONFIG.puddleMaxGap - (w - 1) * 34),
    starEverySeconds: Math.max(0.9, 2.1 - (w - 1) * 0.14),
    fireflyChance: 0.5 + (w - 1) * 0.05,
  };
}

// The palette of a rainy Seoul night: deep blue darks, wet asphalt,
// neon pink and teal signs, and the lantern's warm amber glow.
export const COLORS = {
  skyTop: '#0a0e24',
  skyMid: '#131a3a',
  skyLow: '#1d2547',
  moon: '#f5ecd7',
  buildingFar: '#141a33',
  buildingNear: '#0d1126',
  windowLit: '#ffd166',
  neonPink: '#ff5d8f',
  neonTeal: '#2de1c2',
  neonOrange: '#ff9f43',
  street: '#10142a',
  streetWet: '#1a2044',
  curb: '#232a52',
  puddle: '#0a1030',
  puddleRim: '#4d6fd1',
  lanternBody: '#ffb347',
  lanternCore: '#ffe9a8',
  lanternRim: '#e07b2e',
  star: '#ffd94d',
  starCore: '#fff3b0',
  firefly: '#ffe066',
  text: '#f4f1e6',
  textDim: '#9aa5c8',
  danger: '#ff5d5d',
  dawn: '#ffb347',
};
