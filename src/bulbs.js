// Bulb drawing (001 design §4, 003 design §3). Nothing outside this file knows
// how a bulb looks (001 R8.1). Bulbs are drawn from images (ImageBulbRenderer);
// the code-drawn ProceduralBulbRenderer is kept only as a fallback (003 R4.3).

/**
 * Contract shared by every bulb renderer.
 *
 * @typedef {object} BulbRenderer
 * @property {number} width   logical bulb width (glass), in px
 * @property {number} height  logical bulb height (socket + glass), in px.
 *   The anchor point is the top center: the socket, where the bulb hangs from the cable.
 * @property {(palette: string[], dpr: number, options?: { glow?: number }) => Promise<void>} prepare
 *   Prepares resources (per-color sprites). Called at startup and whenever
 *   the display scale, the palette or the glow changes. `glow` scales the halo
 *   (006 R4; 1 = normal); renderers may ignore it.
 * @property {(ctx: CanvasRenderingContext2D, colorIndex: number, brightness: number, styleIndex?: number) => void} draw
 *   Draws one bulb. `ctx` is already translated to the socket and rotated so
 *   that +y points away from the cable. `brightness` ∈ [0,1]: 0 = off, 1 = on.
 *   `styleIndex` picks one of the renderer's styles (003 Mix); default 0.
 */

/** Space above the socket inside each sprite, so antialiasing is not clipped. */
const TOP_PAD = 2;

/**
 * Code-drawn bulbs (MVP). Pre-renders an "off" and an "on" sprite per color,
 * so each frame only does `drawImage` (no gradients or shadows at runtime, R6).
 *
 * @implements {BulbRenderer}
 */
export class ProceduralBulbRenderer {
  /** @param {{ socketWidth: number, socketHeight: number, glassWidth: number, glassHeight: number, glow: number, socketColor: string }} bulb */
  constructor(bulb) {
    this.spec = bulb;
    this.width = bulb.glassWidth;
    this.height = bulb.socketHeight + bulb.glassHeight;
    // Sprite box in logical px, with room for the glow.
    this.spriteWidth = bulb.glassWidth + 2 * bulb.glow;
    this.spriteHeight = TOP_PAD + this.height + bulb.glow;
    /** @type {{ off: HTMLCanvasElement, on: HTMLCanvasElement }[]} */
    this.sprites = [];
  }

  async prepare(palette, dpr, { glow = 1 } = {}) {
    this.sprites = palette.map((color) => ({
      off: this.#sprite(dpr, (ctx) => this.#paintOff(ctx, color)),
      on: this.#sprite(dpr, (ctx) => this.#paintOn(ctx, color, glow)),
    }));
  }

  draw(ctx, colorIndex, brightness, _styleIndex = 0) {
    const s = this.sprites[colorIndex];
    const x = -this.spriteWidth / 2;
    const y = -TOP_PAD;
    ctx.drawImage(s.off, x, y, this.spriteWidth, this.spriteHeight);
    if (brightness > 0) {
      const alpha = ctx.globalAlpha;
      ctx.globalAlpha = alpha * Math.min(1, brightness);
      ctx.drawImage(s.on, x, y, this.spriteWidth, this.spriteHeight);
      ctx.globalAlpha = alpha;
    }
  }

  /** Creates a sprite canvas at device resolution with the origin at the socket. */
  #sprite(dpr, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(this.spriteWidth * dpr);
    canvas.height = Math.ceil(this.spriteHeight * dpr);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.translate(this.spriteWidth / 2, TOP_PAD);
    paint(ctx);
    return canvas;
  }

  #paintOff(ctx, color) {
    const { glassWidth: gw, glassHeight: gh, socketHeight: sh } = this.spec;
    this.#glassPath(ctx);
    const g = ctx.createLinearGradient(-gw / 2, 0, gw / 2, 0);
    g.addColorStop(0, mix(color, '#000000', 0.55));
    g.addColorStop(0.5, mix(color, '#000000', 0.35));
    g.addColorStop(1, mix(color, '#000000', 0.65));
    ctx.fillStyle = g;
    ctx.fill();
    // A faint reflection so unlit bulbs still read as glass.
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(-gw * 0.18, sh + gh * 0.38, gw * 0.1, gh * 0.18, 0.15, 0, Math.PI * 2);
    ctx.fill();
    this.#paintSocket(ctx);
  }

  #paintOn(ctx, color, glowFactor) {
    const { glassWidth: gw, glassHeight: gh, socketHeight: sh, glow } = this.spec;
    const cy = sh + gh * 0.55;

    // Glow.
    const r = gh / 2 + glow;
    const halo = ctx.createRadialGradient(0, cy, 0, 0, cy, r);
    halo.addColorStop(0, rgba(color, Math.min(1, 0.55 * glowFactor)));
    halo.addColorStop(0.45, rgba(color, Math.min(1, 0.22 * glowFactor)));
    halo.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(-this.spriteWidth / 2, -TOP_PAD, this.spriteWidth, this.spriteHeight);

    // Lit glass: hot core fading into the color.
    this.#glassPath(ctx);
    const core = ctx.createRadialGradient(-gw * 0.08, cy - gh * 0.05, 0, 0, cy, gh * 0.6);
    core.addColorStop(0, mix(color, '#ffffff', 0.85));
    core.addColorStop(0.35, mix(color, '#ffffff', 0.35));
    core.addColorStop(1, color);
    ctx.fillStyle = core;
    ctx.fill();

    this.#paintSocket(ctx);
  }

  #paintSocket(ctx) {
    const { socketWidth: w, socketHeight: h, socketColor } = this.spec;
    ctx.fillStyle = socketColor;
    roundRect(ctx, -w / 2, 0, w, h + 1, 1.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(-w / 2 + 1, 1, 1, h - 1);
  }

  /** Classic C9-style teardrop: narrow at the socket, widest past the middle. */
  #glassPath(ctx) {
    const { socketWidth, glassWidth, glassHeight: gh, socketHeight: y0 } = this.spec;
    const s = socketWidth / 2;
    const g = glassWidth / 2;
    ctx.beginPath();
    ctx.moveTo(-s, y0);
    ctx.bezierCurveTo(-g * 1.05, y0 + gh * 0.3, -g * 1.1, y0 + gh * 0.75, 0, y0 + gh);
    ctx.bezierCurveTo(g * 1.1, y0 + gh * 0.75, g * 1.05, y0 + gh * 0.3, s, y0);
    ctx.closePath();
  }
}

/** Loaded artwork (003 design §1), shared by every renderer and the ornaments. */
let artPromise = null;

/**
 * Loads every image listed in the manifest once. Resolves to a map
 * file → HTMLImageElement; rejects if any image fails (003 R4.3).
 */
export function loadArt(manifest) {
  if (!artPromise) {
    const files = new Set();
    const collect = (v) => {
      if (typeof v === 'string' && v.endsWith('.png')) files.add(v);
      else if (v && typeof v === 'object') Object.values(v).forEach(collect);
    };
    collect(manifest);
    artPromise = Promise.all(
      [...files].map(async (file) => {
        // A failed load is retried twice, so one hiccup does not fall back to the built-in bulbs.
        let img;
        for (let attempt = 0; ; attempt++) {
          img = new Image();
          try {
            await new Promise((resolve, reject) => {
              img.onload = resolve;
              img.onerror = () => reject(new Error(`could not load ${file}`));
              img.src = file;
            });
            break;
          } catch (e) {
            if (attempt >= 2) throw e;
            await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
          }
        }
        // Decoding ahead is only an optimization; it may fail where loading did not.
        await img.decode().catch(() => {});
        return [file, img];
      }),
    ).then((entries) => new Map(entries));
  }
  return artPromise;
}

/**
 * Logical size of one style's glass (003 design §3): `glassHeight` below the
 * socket at the image's ratio, width capped at `maxGlassWidth × glassWidth`.
 * `seam` is how far the image reaches up into the socket.
 */
export function glassSize(bulb, styleArt) {
  let k = bulb.glassHeight / (styleArt.h - styleArt.seam);
  k = Math.min(k, (bulb.maxGlassWidth * bulb.glassWidth) / styleArt.w);
  return { w: styleArt.w * k, h: styleArt.h * k, seam: styleArt.seam * k };
}

/**
 * Draws a neutral gray image tinted with `color` into a new canvas of
 * device size (w, h): multiply by the color, keep the image's alpha, then
 * optionally lift it toward the color and screen its own light back on top.
 */
export function tintImage(img, color, w, h, { lift = 0, light = 0 } = {}) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(img, 0, 0, c.width, c.height);
  if (lift > 0) {
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = lift;
    g.fillRect(0, 0, c.width, c.height);
  }
  if (light > 0) {
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = light;
    g.drawImage(img, 0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-in';
    g.globalAlpha = 1;
    g.drawImage(img, 0, 0, c.width, c.height);
  }
  return c;
}

/**
 * Bulbs drawn from images (003): one or more styles, each with a gray glass
 * (off and on) tinted with the palette, and the shared socket on top.
 * Pre-renders an off and an on sprite per style and color, so each frame only
 * does `drawImage`, like the procedural renderer (001 R6).
 *
 * @implements {BulbRenderer}
 */
export class ImageBulbRenderer {
  /**
   * @param {object} bulb    scaled bulb config (config.js `bulb`)
   * @param {object} art     BULB_ART from src/art/manifest.js
   * @param {string[]} styles art style ids, in garland order (one unless Mix)
   * @param {Map<string, HTMLImageElement>} images loaded artwork
   */
  constructor(bulb, art, styles, images) {
    this.spec = bulb;
    this.art = art;
    this.styles = styles;
    this.images = images;
    this.glass = styles.map((id) => glassSize(bulb, art.styles[id]));
    this.width = Math.max(...this.glass.map((g) => g.w));
    this.height = bulb.socketHeight + bulb.glassHeight;
    this.spriteWidth = this.width + 2 * bulb.glow;
    this.spriteHeight = TOP_PAD + this.height + bulb.glow;
    /** sprites[style][color] */
    this.sprites = [];
  }

  async prepare(palette, dpr, { glow = 1 } = {}) {
    this.sprites = this.styles.map((id, si) =>
      palette.map((color) => ({
        off: this.#sprite(dpr, (ctx) => this.#paint(ctx, id, si, color, false, glow, dpr)),
        on: this.#sprite(dpr, (ctx) => this.#paint(ctx, id, si, color, true, glow, dpr)),
      })),
    );
  }

  draw(ctx, colorIndex, brightness, styleIndex = 0) {
    const s = this.sprites[styleIndex % this.sprites.length][colorIndex];
    const x = -this.spriteWidth / 2;
    const y = -TOP_PAD;
    ctx.drawImage(s.off, x, y, this.spriteWidth, this.spriteHeight);
    if (brightness > 0) {
      const alpha = ctx.globalAlpha;
      ctx.globalAlpha = alpha * Math.min(1, brightness);
      ctx.drawImage(s.on, x, y, this.spriteWidth, this.spriteHeight);
      ctx.globalAlpha = alpha;
    }
  }

  #sprite(dpr, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(this.spriteWidth * dpr);
    canvas.height = Math.ceil(this.spriteHeight * dpr);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.translate(this.spriteWidth / 2, TOP_PAD);
    ctx.imageSmoothingQuality = 'high';
    paint(ctx);
    return canvas;
  }

  #paint(ctx, id, si, color, lit, glowFactor, dpr) {
    const { socketHeight: sh, glassHeight: gh, glow, coreLight, offLift } = this.spec;
    const g = this.glass[si];
    const style = this.art.styles[id];

    if (lit) {
      const cy = sh + gh * 0.55;
      const r = Math.max(gh, g.w) / 2 + glow;
      const halo = ctx.createRadialGradient(0, cy, 0, 0, cy, r);
      halo.addColorStop(0, rgba(color, Math.min(1, 0.55 * glowFactor)));
      halo.addColorStop(0.45, rgba(color, Math.min(1, 0.22 * glowFactor)));
      halo.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(-this.spriteWidth / 2, -TOP_PAD, this.spriteWidth, this.spriteHeight);
    }

    const img = this.images.get(lit ? style.on : style.off);
    const tinted = tintImage(img, color, g.w * dpr, g.h * dpr, lit ? { light: coreLight } : { lift: offLift });
    ctx.drawImage(tinted, -g.w / 2, sh - g.seam, g.w, g.h);

    const sock = this.art.socket;
    const sw = (sh * sock.w) / sock.h;
    ctx.drawImage(this.images.get(sock.file), -sw / 2, 0, sw, sh);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function parseHex(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Mixes color `a` toward color `b` by `t` ∈ [0,1]. */
function mix(a, b, t) {
  const ca = parseHex(a);
  const cb = parseHex(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function rgba(hex, alpha) {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}
