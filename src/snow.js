// Snowfall from the lights (010 design §3). A small particle system with no
// DOM access, so it can be tested with `node --test` and a fixed random.

/**
 * @typedef {{ x: number, y: number }} Point
 * @typedef {{ x: number, y: number, size: number, angle: number, alpha: number,
 *             variant: number, dot: boolean }} Flake  what to draw
 */

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

export class Snowfall {
  /**
   * @param {object} params  CONFIG.snow
   * @param {{ random?: () => number, variants?: number }} [options]
   */
  constructor(params, { random = Math.random, variants = 4 } = {}) {
    this.p = params;
    this.random = random;
    this.variants = variants;
    this.sources = [];
    this.width = 0;
    this.maxDepth = 0;
    this.bulbHeight = 1;
    this.spawning = false;
    this.owed = 0; // fractional flakes carried between steps
    this.lastSource = -1;
    /** @type {any[]} */
    this.live = [];
  }

  /**
   * Where flakes start (the bottom of each top-edge bulb's glass) and how far
   * they may fall, in logical px from the top of the window.
   */
  setSources(points, { width, maxDepth, bulbHeight }) {
    this.sources = points;
    this.width = width;
    this.maxDepth = maxDepth;
    this.bulbHeight = bulbHeight;
    // Flakes that no longer fit (smaller screen) end where they are.
    this.live = this.live.filter((f) => f.y < maxDepth);
    for (const f of this.live) f.end = Math.min(f.end, maxDepth);
  }

  setSpawning(on) {
    this.spawning = on;
    if (!on) this.owed = 0;
  }

  /** True while there is anything to animate. */
  get active() {
    return (this.spawning && this.sources.length > 0) || this.live.length > 0;
  }

  /** Advances the snow by dt ms. */
  step(dt) {
    const p = this.p;
    const ms = Math.min(Math.max(dt, 0), p.maxStep);
    const s = ms / 1000;
    for (const f of this.live) {
      f.age += ms;
      f.y += f.speed * s;
      f.phase += f.swaySpeed * s;
      f.angle += f.spin * s;
    }
    this.live = this.live.filter((f) => f.y < f.end);
    if (this.spawning && this.sources.length) {
      this.owed += (p.rate * this.width) / 1000 * s;
      while (this.owed >= 1) {
        this.owed -= 1;
        if (this.live.length < p.max) this.live.push(this.#newFlake());
      }
    }
  }

  /** @returns {Flake[]} */
  get flakes() {
    const p = this.p;
    return this.live.map((f) => {
      const fall = Math.min(1, Math.max(0, (f.y - f.y0) / (f.end - f.y0)));
      const alpha = Math.min(1, f.age / p.fadeIn) * (1 - ease(fall));
      return {
        x: f.x0 + f.sway * Math.sin(f.phase),
        y: f.y,
        size: f.size,
        angle: f.angle,
        alpha: Math.max(0, Math.min(1, alpha)),
        variant: f.variant,
        dot: f.dot,
      };
    });
  }

  #newFlake() {
    const p = this.p;
    const r = this.random;
    // Never the same bulb twice in a row, and a little to either side of it,
    // so flakes do not line up in columns.
    const n = this.sources.length;
    let i = Math.floor(r() * n);
    if (n > 1 && i === this.lastSource) i = (i + 1 + Math.floor(r() * (n - 1))) % n;
    this.lastSource = i;
    const src = this.sources[i];
    const t = r(); // 0 = smallest, 1 = largest
    const sizeRatio = lerp(p.size[0], p.size[1], t);
    const end = Math.max(src.y + 1, lerp(p.end[0], p.end[1], r()) * this.maxDepth);
    return {
      x0: src.x + lerp(-p.jitter, p.jitter, r()) * this.bulbHeight,
      y0: src.y,
      y: src.y,
      end,
      size: sizeRatio * this.bulbHeight,
      dot: sizeRatio < p.dotBelow,
      speed: lerp(p.speed[0], p.speed[1], t) * lerp(0.8, 1.2, r()),
      sway: lerp(p.sway[0], p.sway[1], r()),
      swaySpeed: lerp(p.swaySpeed[0], p.swaySpeed[1], r()),
      phase: r() * Math.PI * 2,
      spin: (lerp(p.spin[0], p.spin[1], r()) * Math.PI) / 180 * (r() < 0.5 ? -1 : 1),
      angle: r() * Math.PI * 2,
      variant: Math.floor(r() * this.variants),
      age: 0,
    };
  }
}

/**
 * Where snow starts: the bottom of the glass of every top-edge bulb.
 * In Full mode the top edge's bulbs are the ones whose angle is near 0
 * (cable along the top, 004 design §2); in Top mode all bulbs.
 */
export function snowSources(bulbs, mode, bulbHeight) {
  const top = mode === 'full' ? bulbs.filter((b) => Math.abs(Math.sin(b.angle)) < 0.8 && Math.cos(b.angle) > 0) : bulbs;
  return top.map((b) => ({
    x: b.x - Math.sin(b.angle) * bulbHeight * 0.9,
    y: b.y + Math.cos(b.angle) * bulbHeight * 0.9,
  }));
}
