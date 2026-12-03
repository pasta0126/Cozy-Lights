// Ornament layout (003 design §4). Pure functions: no DOM access, so they can
// be tested with `node --test`.

import { CONFIG, bulbHeight } from './config.js';
import { frameDepth } from './garland.js';
import { glassSize } from './bulbs.js';

/**
 * @typedef {{ x: number, y: number }} Anchor
 * @typedef {{ type: string, variant: number }} Item
 * @typedef {{ x: number, y: number, drop: number, w: number, h: number,
 *             left: number, type: string, variant: number, colorIndex: number }} Ornament
 *   (x, y) is the hook; the ornament's box is [left, left + w] × [y + drop, y + drop + h].
 * @typedef {{ seed: number, picks: { hook: number, type: string, variant: number }[] }} Specials
 */

/** Step used when searching for the drop and the scale, in logical px / fraction. */
const DROP_STEP = 0.5;
const SCALE_STEP = 0.05;

/**
 * Hooks that get ornaments (003 R2.2, R2.3): the top edge only, without the
 * Top-mode hooks at the very ends of the screen (an ornament there would be cut).
 */
export function ornamentHooks(layout, mode) {
  if (mode === 'full') return layout.topAnchors ?? [];
  return layout.anchors.slice(1, -1);
}

/**
 * The fixed, varied sequence of a set (R2.4): round-robin by type, then by
 * variant: bauble 1, bell 1, snowflake 1, bauble 2, …
 */
export function ornamentSequence(types, art) {
  const most = Math.max(0, ...types.map((t) => art[t].length));
  const items = [];
  for (let v = 0; v < most; v++) {
    for (const type of types) if (v < art[type].length) items.push({ type, variant: v });
  }
  return items;
}

/** Small seeded PRNG (mulberry32): the same seed gives the same picks. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Where the specials (Tió, caganer) go (R2.9): one hook each, never shared,
 * random from the seed. The previous picks are kept while the seed is the
 * same and their hooks still exist.
 *
 * @returns {Specials}
 */
export function pickSpecials(seed, types, hookCount, art, previous = null) {
  if (
    previous &&
    previous.seed === seed &&
    previous.picks.length === Math.min(types.length, hookCount) &&
    previous.picks.every((p) => p.hook < hookCount)
  ) {
    return previous;
  }
  const random = rng(seed);
  const shuffled = [...types].sort(() => random() - 0.5);
  const kinds = shuffled.slice(0, Math.min(types.length, hookCount));
  const used = new Set();
  const picks = kinds.map((type) => {
    let hook;
    do hook = Math.floor(random() * hookCount);
    while (used.has(hook));
    used.add(hook);
    return { hook, type, variant: Math.floor(random() * art[type].length) };
  });
  return { seed, picks };
}

/**
 * Lays out the ornaments of a set on the given hooks (design §4).
 *
 * @param {Anchor[]} hooks
 * @param {Array<{x:number,y:number,angle:number,styleIndex:number}>} bulbs  the garland's bulbs
 * @param {object} config   effective config (appearanceConfig)
 * @param {object} art      ORNAMENT_ART from src/art/manifest.js
 * @param {object} bulbArt  BULB_ART from src/art/manifest.js
 * @param {Specials | null} specials
 * @returns {Ornament[]}
 */
export function layoutOrnaments(hooks, bulbs, config, art, bulbArt, specials) {
  const { types } = config.ornaments;
  const special = new Map((specials?.picks ?? []).map((p) => [p.hook, p]));
  const sequence = ornamentSequence(types, art);
  const boxes = bulbBoxes(bulbs, config, bulbArt);
  const items = [];
  let k = 0;
  hooks.forEach((hook, i) => {
    let item = special.get(i);
    let colorIndex = 0;
    if (!item) {
      if (!sequence.length) return;
      item = sequence[k % sequence.length];
      colorIndex = k % config.palette.length;
      k++;
    }
    items.push({ hook, item, colorIndex });
  });
  // Every ornament hangs on a thread, all at the same length (R2.2, 1.3.1).
  // Lowering an ornament can make it meet a bulb it cleared higher up, so the
  // common length grows until every ornament clears the bulbs at that length.
  const place = (drop) => items.map(({ hook, item }) => placeOrnament(hook, art[item.type][item.variant], boxes, config, drop));
  let drop = config.ornament.minDrop * bulbHeight(config.bulb);
  for (let next = drop; ; drop = next) {
    next = Math.max(drop, ...place(drop).map((o) => o.drop));
    if (next === drop) break;
  }
  return items.map(({ hook, item, colorIndex }) => ({
    ...placeOrnament(hook, art[item.type][item.variant], boxes, config, drop),
    type: item.type,
    variant: item.variant,
    colorIndex,
  }));
}

/**
 * Size and drop of one ornament (R2.7): 1.3 × bulb height, as wide as its
 * image allows (capped); hung at least `minDrop` and low enough to clear the
 * bulbs; scaled down if it would not fit the band.
 */
export function placeOrnament(hook, img, boxes, config, minDrop = 0) {
  const { ornament, anchorY } = config;
  const f = config.bulb.glassHeight / CONFIG.bulb.glassHeight; // size factor (CONFIG is Large)
  const margin = ornament.margin * f;
  const maxBottom = frameDepth(config);
  const full = ornament.height * bulbHeight(config.bulb);
  const near = boxes.filter((b) => Math.abs(b.cx - hook.x) < full * 2);
  for (let scale = 1; ; scale -= SCALE_STEP) {
    const h = full * scale;
    const w = Math.min((h * img.w) / img.h, ornament.maxWidth * h);
    const left = hook.x - img.hangX * w;
    let drop = minDrop;
    while (near.some((b) => hits(b.corners, left - margin, anchorY + drop - margin, w + 2 * margin, h + 2 * margin))) {
      drop += DROP_STEP;
    }
    if (anchorY + drop + h <= maxBottom || scale <= SCALE_STEP * 2) {
      return { x: hook.x, y: anchorY, drop, w, h, left };
    }
  }
}

/** Every bulb as a rotated rectangle (glass + socket), in logical px. */
export function bulbBoxes(bulbs, config, bulbArt) {
  const styles = config.bulbStyles ?? ['classic'];
  const height = bulbHeight(config.bulb);
  const halfWidths = styles.map((id) => {
    const g = bulbArt ? glassSize(config.bulb, bulbArt.styles[id]).w : config.bulb.glassWidth;
    return g / 2;
  });
  return bulbs.map((b) => {
    const hw = halfWidths[b.styleIndex % halfWidths.length];
    const cos = Math.cos(b.angle);
    const sin = Math.sin(b.angle);
    const corners = [[-hw, 0], [hw, 0], [hw, height], [-hw, height]].map(([u, v]) => [
      b.x + u * cos - v * sin,
      b.y + u * sin + v * cos,
    ]);
    return { cx: b.x, corners };
  });
}

/** Whether a convex polygon and an axis-aligned rectangle overlap (separating axes). */
export function hits(poly, x, y, w, h) {
  const rect = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const axes = [[1, 0], [0, 1]];
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    axes.push([ay - by, bx - ax]);
  }
  for (const [nx, ny] of axes) {
    const project = (pts) => pts.map(([px, py]) => px * nx + py * ny);
    const a = project(poly);
    const b = project(rect);
    if (Math.max(...a) <= Math.min(...b) || Math.max(...b) <= Math.min(...a)) return false;
  }
  return true;
}
