// Lantern Hop — seeded randomness.
// A tiny mulberry32 generator plus helpers, so a screenshot mode can ask
// for a fixed world ("seed 7") and always get the same puddles, stars and
// rain. Gameplay uses a fresh random seed per run; screenshots pin one.

// mulberry32: small, fast, and good enough for placing puddles and stars.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A float in [min, max).
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// A whole number in [min, max] (both ends included).
export function int(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// A seed from whatever the clock and a little entropy give us, so two
// runs never open the same world.
export function freshSeed() {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

// True with probability p (0..1).
export function chance(rng, p) {
  return rng() < p;
}

// One element of an array, picked uniformly.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

// A shuffled copy of an array (Fisher-Yates), using the seeded rng.
export function shuffled(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
