// Light effects / programs (005 design §1–2). Pure functions of time: the same
// t gives the same picture on every monitor, with no per-bulb state.

import * as alternation from './animation.js';

/**
 * @typedef {{ dim: number, hold: number, fade: number, factor: number }} EffectContext
 *   dim: brightness of an "off" bulb; hold/fade: the Alternate timings for the
 *   current speed; factor: speed multiplier (Slow 0.5, Normal 1, Fast 2).
 * @typedef {{
 *   brightness: (index: number, count: number, t: number, ctx: EffectContext) => number,
 *   nextChangeAt: (t: number, ctx: EffectContext) => number,
 * }} Effect
 */

/** Smooth 0→1 easing, flat at both ends (same as the 1.0 alternation). */
const ease = alternation.ease;
const lerp = (a, b, x) => a + (b - a) * x;
const mod = (a, n) => ((a % n) + n) % n;
const level = (ctx, x) => ctx.dim + (1 - ctx.dim) * x;
const always = (t) => t;

/** Deterministic pseudo-random number in [0, 1) from two integers. */
export function hash(a, b = 0) {
  let h = Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x632be5ab, 0x85ebca6b);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Eases between the value of the previous step and the current one over `edge` of each step. */
function stepped(u, valueAt, edge = 0.4) {
  const k = Math.floor(u);
  const x = u - k;
  return lerp(valueAt(k - 1), valueAt(k), ease(x / edge));
}

const GOLDEN = 0.6180339887498949;

/** @type {Record<string, Effect>} */
export const EFFECTS = {
  alternate: {
    brightness: (i, n, t, ctx) => alternation.brightness(i, t, ctx),
    nextChangeAt: (t, ctx) => alternation.nextChangeAt(t, ctx),
  },

  // Random-looking but stateless: bulb i has a fixed position frac(i·φ) on a
  // circle (evenly spread, so any 35 % window holds about 35 % of the bulbs);
  // each 0.7 s slot moves a random window over it, and the bulbs inside go dim.
  twinkle: {
    brightness: (i, n, t, ctx) => {
      const slot = 700 / ctx.factor;
      const valueAt = (k) => (mod(i * GOLDEN + hash(k, 7), 1) < 0.35 ? 0 : 1);
      return level(ctx, stepped(t / slot, valueAt));
    },
    nextChangeAt: always,
  },

  // "3 lit, 1 dim" stepping along the garland.
  chase: {
    brightness: (i, n, t, ctx) => {
      const step = 250 / ctx.factor;
      return level(ctx, stepped(t / step, (k) => (mod(i - k, 4) === 3 ? 0 : 1)));
    },
    nextChangeAt: always,
  },

  waves: {
    brightness: (i, n, t, ctx) => {
      const period = 3000 / ctx.factor;
      return level(ctx, 0.5 + 0.5 * Math.sin(2 * Math.PI * (i / 8 - t / period)));
    },
    nextChangeAt: always,
  },

  breathe: {
    brightness: (i, n, t, ctx) => level(ctx, breath(t * ctx.factor)),
    nextChangeAt: always,
  },

  // Two slow breaths, then three short soft-edged flashes.
  'breathe-flash': {
    brightness: (i, n, t, ctx) => {
      const s = mod(t * ctx.factor, BREATHS + FLASHES);
      return level(ctx, s < BREATHS ? breath(s) : flash(s - BREATHS));
    },
    nextChangeAt: always,
  },

  // Light up one by one, hold, go dim one by one, rest.
  fill: {
    brightness: (i, n, t, ctx) => {
      const s = mod(t * ctx.factor, FILL_CYCLE);
      const delta = FILL_SWEEP / Math.max(1, n);
      if (s < FILL_SWEEP + FILL_HOLD) return level(ctx, ease((s - i * delta) / FILL_EDGE));
      const e = s - FILL_SWEEP - FILL_HOLD;
      return level(ctx, 1 - ease((e - i * delta) / FILL_EDGE));
    },
    nextChangeAt: always,
  },

  steady: {
    brightness: () => 1,
    nextChangeAt: () => Infinity,
  },
};

const BREATH = 4000;
const BREATHS = 2 * BREATH;
const FLASH = 500;
const FLASH_ON = 250;
const FLASH_EDGE = 60;
const FLASHES = 3 * FLASH;
const FILL_SWEEP = 2500;
const FILL_HOLD = 1500;
const FILL_EDGE = 250;
const FILL_REST = 800;
const FILL_CYCLE = 2 * FILL_SWEEP + FILL_HOLD + FILL_EDGE + FILL_REST;

/** 0 → 1 → 0 over one breath, smooth everywhere. */
function breath(s) {
  const p = mod(s, BREATH) / BREATH;
  return ease(1 - Math.abs(2 * p - 1));
}

/** Three flashes: on for FLASH_ON with eased edges, then dim (005 R2.5). */
function flash(s) {
  const w = mod(s, FLASH);
  if (w < FLASH_EDGE) return ease(w / FLASH_EDGE);
  if (w < FLASH_ON - FLASH_EDGE) return 1;
  if (w < FLASH_ON) return ease((FLASH_ON - w) / FLASH_EDGE);
  return 0;
}

/** Effects played by Cycle All and Shuffle (everything but Steady). */
export const PLAYLIST = ['alternate', 'twinkle', 'chase', 'waves', 'breathe', 'breathe-flash', 'fill'];
export const SEGMENT = 30000;
export const BLEND = 1500;

/** Which effect a playlist mode plays in segment k. */
export function playlistEffect(mode, k) {
  const N = PLAYLIST.length;
  if (mode === 'cycle') return PLAYLIST[mod(k, N)];
  // Shuffle: each block of N segments is a random order of all effects; the
  // first of a block is never the last of the previous one (005 R1).
  const block = Math.floor(k / N);
  const order = shuffled(block);
  if (order[0] === shuffled(block - 1)[N - 1]) [order[0], order[1]] = [order[1], order[0]];
  return order[mod(k, N)];
}

function shuffled(block) {
  const order = [...PLAYLIST];
  for (let j = order.length - 1; j > 0; j--) {
    const r = Math.floor(hash(block, j + 101) * (j + 1));
    [order[j], order[r]] = [order[r], order[j]];
  }
  return order;
}

/** A Cycle All / Shuffle effect: segments of SEGMENT, blended over BLEND (005 design §2). */
function playlist(mode) {
  return {
    brightness: (i, n, t, ctx) => {
      const seg = SEGMENT / ctx.factor;
      const k = Math.floor(t / seg);
      const x = t - k * seg;
      const current = EFFECTS[playlistEffect(mode, k)].brightness(i, n, t, ctx);
      if (x < seg - BLEND) return current;
      const next = EFFECTS[playlistEffect(mode, k + 1)].brightness(i, n, t, ctx);
      return lerp(current, next, ease((x - (seg - BLEND)) / BLEND));
    },
    nextChangeAt: always,
  };
}

EFFECTS.cycle = playlist('cycle');
EFFECTS.shuffle = playlist('shuffle');

/** Effect ids, in menu order. Must match `Effect` in src-tauri/src/settings.rs. */
export const EFFECT_IDS = Object.keys(EFFECTS);
