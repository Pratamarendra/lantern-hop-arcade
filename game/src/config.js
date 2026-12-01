// Lantern Hop — tuning numbers and colours in one place.
// A small paper-lantern spirit hops a rainy Seoul street at night,
// jumping rain puddles and catching stars until dawn.
// The playfield is a fixed 1280x720 logical area; the renderer scales
// it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The lantern: its feet sit on the ground when it is not jumping.
 *  Two jumps per airtime: the second one is slightly weaker. */
export const LANTERN = {
  x: 180,
  width: 56,
  height: 64,
  gravity: 2500,
  jumpSpeed: 1080,
  doubleJumpSpeed: 960,
  maxJumps: 2,
  invulnerable: 2.5,
};

export const LIVES = 3;

/** Rain puddles: the hazard. They slide in from the right on the ground. */
export const PUDDLE = {
  minWidth: 46,
  maxWidth: 100,
  height: 20,
  speed: 230,
  speedPerLevel: 26,
  interval: 1.9,
  intervalScale: 0.93,
  minInterval: 0.8,
};

/** Stars: the points. Caught mid-air; each one in a row without a hit pays more. */
export const STAR = {
  size: 26,
  points: 10,
  comboStep: 5,
  comboMax: 50,
  interval: 0.9,
  intervalJitter: 0.7,
};

/** Fireflies: rare, golden, worth a flat bonus and a free breather. */
export const FIREFLY = {
  size: 30,
  points: 50,
  interval: 24,
};

/** A level lasts this many seconds; reaching the end of the last level wins the game. */
export const LEVEL = { seconds: 15, max: 8 };

/** Distance score: metres per second at level 1, growing with the level. */
export const DISTANCE = { metresPerSecond: 12, perLevel: 1.5 };

/** How many moving things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 48;

/** Rain streaks drawn in the background, recycled forever. */
export const RAIN_COUNT = 90;

export const PALETTE = {
  backdrop: '#0b1026',
  skyTop: '#141a3a',
  skyBottom: '#2a1a4a',
  ground: '#0a0e24',
  groundLine: '#3a4a8a',
  moon: '#ffe9a8',
  building: '#1a2140',
  buildingLit: '#ffd27a',
  lantern: '#ffb347',
  lanternDeep: '#c41c83',
  lanternFace: '#191419',
  puddle: '#4db8ff',
  puddleLight: '#7fd4ff',
  star: '#ffe066',
  firefly: '#ffd700',
  rain: 'rgba(170,200,255,0.35)',
  panel: '#1c2340',
  text: '#f4ead8',
  muted: '#9aa3c7',
  danger: '#ff5a5a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lantern-hop.best';
