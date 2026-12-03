// Entry point: canvas sizing, layout, animation loop and events from the tray
// (001 design §5, §6, §13; 004 design §3, §4; 006 design §2; 003 design §3–5; 010 design §4).

import { CONFIG, SWITCH_FADE, appearanceConfig, normalizeAppearance, bulbHeight } from './config.js';
import { layoutGarland, layoutFrame } from './garland.js';
import { ProceduralBulbRenderer, ImageBulbRenderer, loadArt, tintImage } from './bulbs.js';
import { ornamentHooks, pickSpecials, layoutOrnaments } from './ornaments.js';
import { BULB_ART, ORNAMENT_ART, SNOW_ART } from './art/manifest.js';
import { Snowfall, snowSources } from './snow.js';
import { ease } from './animation.js';
import { EFFECTS } from './effects.js';

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('garland'));
const ctx = canvas.getContext('2d');
const frameInterval = 1000 / CONFIG.maxFps;

// Initial state from Rust (002 design §6); defaults when opened outside the app.
const initial = window.__COZY__ ?? {};
let appearance = normalizeAppearance(initial);
let paused = Boolean(initial.paused);
let config = appearanceConfig(CONFIG, appearance);

let renderer = new ProceduralBulbRenderer(config.bulb);
let preparedFor = ''; // what the renderer's sprites were made for
/** Loaded artwork, or null if it failed: then 1.2 bulbs and no ornaments (003 R4.3). */
let images = null;
const artReady = loadArt({ BULB_ART, ORNAMENT_ART, SNOW_ART })
  .then((map) => (images = map))
  .catch((e) => console.warn('cozy-lights: artwork failed to load, using the built-in bulbs', e));
/** Where the Tió and the caganer hang (003 R2.9), kept across relayouts. */
let specials = null;
let dpr = 1;
/** @type {{ bulbs: any[], cable: any[], hooks: {x:number,y:number}[], bands: {x:number,y:number,w:number,h:number}[], ornaments: any[] } | null} */
let layout = null;
/** Pre-rendered cable layer, regenerated only on relayout. */
let cableLayer = null;

/** Snowfall from the top lights (010); each window has its own random snow (R2.6). */
const snow = new Snowfall(CONFIG.snow, { variants: SNOW_ART.length });
/** White snowflake sprites and a soft dot, made on relayout (010 design §4). */
let snowSprites = null;
/** The area the snow may cover, cleared every frame while it falls. */
let snowBand = null;
/** Whether the previous frame drew snow, so its last flakes get cleared too. */
let snowDrawn = false;
let snowTime = 0;

/** Pause/resume, speed or effect change in progress: per-bulb brightness when it started. */
let fadeFrom = null;
let fadeStart = 0;
let fadeDuration = 1000;

let rafId = 0;
let timerId = 0;
let lastFrame = 0;
/** Frames drawn, for checking that nothing is drawn while paused (001 T3.3). */
window.__COZY_FRAMES__ = 0;

/** Recomputes everything that depends on the window, display scale or appearance. */
async function relayout() {
  await artReady;
  dpr = window.devicePixelRatio || 1;
  config = appearanceConfig(CONFIG, appearance);
  const spritesKey = `${appearance.size}|${appearance.theme}|${appearance.glow}|${appearance.bulbStyle}@${dpr}`;
  if (spritesKey !== preparedFor) {
    const next = images
      ? new ImageBulbRenderer(config.bulb, BULB_ART, config.bulbStyles, images)
      : new ProceduralBulbRenderer(config.bulb);
    await next.prepare(config.palette, dpr, { glow: config.glow });
    renderer = next;
    preparedFor = spritesKey;
  }
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  if (!canvas.width || !canvas.height) {
    // Not sized yet (e.g. a window that was just created): wait for `resize`.
    layout = null;
    return;
  }
  layout = computeLayout(innerWidth, innerHeight);
  fadeFrom = null; // bulb count may have changed
  cableLayer = renderCable(layout);
  setupSnow(innerWidth, innerHeight);
  draw(Date.now());
  schedule();
}

/** Top strip or full frame (004), in a common shape for drawing. */
function computeLayout(W, H) {
  if (config.mode === 'full') {
    const f = layoutFrame(W, H, config);
    return { bulbs: f.bulbs, cable: f.cable, hooks: f.corners, bands: f.bands, ornaments: ornaments(f) };
  }
  const g = layoutGarland(W, config);
  const cable = [{ type: 'move', x: 0, y: config.anchorY }];
  for (const arc of g.arcs) {
    cable.push({ type: 'quad', cx: (arc.x0 + arc.x1) / 2, cy: config.anchorY + 2 * config.sag, x: arc.x1, y: config.anchorY });
  }
  const hooks = g.anchors.map((a) => ({ x: Math.min(Math.max(a.x, hookRadius()), W - hookRadius()), y: a.y }));
  return { bulbs: g.bulbs, cable, hooks, bands: [{ x: 0, y: 0, w: W, h: H }], ornaments: ornaments(g) };
}

/** Ornaments on the top edge (003 R2), or none without artwork. */
function ornaments(layout) {
  const set = config.ornaments;
  if (!images || (!set.types.length && !set.specials.length)) return [];
  const hooks = ornamentHooks(layout, config.mode);
  specials = pickSpecials(config.ornamentSeed, set.specials, hooks.length, ORNAMENT_ART, specials);
  return layoutOrnaments(hooks, layout.bulbs, config, ORNAMENT_ART, BULB_ART, specials);
}

function hookRadius() {
  return config.cableWidth * 1.25;
}

function renderCable({ cable, hooks, ornaments }) {
  const layer = document.createElement('canvas');
  layer.width = canvas.width;
  layer.height = canvas.height;
  const c = layer.getContext('2d');
  c.scale(dpr, dpr);
  c.strokeStyle = config.cableColor;
  c.lineWidth = config.cableWidth;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  for (const p of cable) {
    if (p.type === 'move') c.moveTo(p.x, p.y);
    else if (p.type === 'line') c.lineTo(p.x, p.y);
    else c.quadraticCurveTo(p.cx, p.cy, p.x, p.y);
  }
  c.stroke();
  // Small hooks at the anchor points (corners in Full mode).
  c.fillStyle = config.cableColor;
  for (const h of hooks) {
    c.beginPath();
    c.arc(h.x, h.y, hookRadius(), 0, Math.PI * 2);
    c.fill();
  }
  // Ornaments never change, so they live here and cost nothing per frame (003 design §5).
  c.lineWidth = config.cableWidth / 2;
  for (const o of ornaments) {
    if (o.drop > 0) {
      c.beginPath();
      c.moveTo(o.x, o.y);
      c.lineTo(o.x, o.y + o.drop + 1);
      c.stroke();
    }
    drawOrnament(c, o);
  }
  return layer;
}

/** One ornament: its theme-tinted layer (baubles, bells, snowflakes) under its fixed one. */
function drawOrnament(c, o) {
  const art = ORNAMENT_ART[o.type][o.variant];
  const top = o.y + o.drop;
  c.imageSmoothingQuality = 'high';
  if (art.tint) {
    const color = config.palette[o.colorIndex % config.palette.length];
    const tinted = tintImage(images.get(art.tint), color, o.w * dpr, o.h * dpr, { light: CONFIG.bulb.coreLight });
    c.drawImage(tinted, o.left, top, o.w, o.h);
  }
  if (art.fixed) c.drawImage(images.get(art.fixed), o.left, top, o.w, o.h);
}

/**
 * Where the snow starts and how deep it may fall (010 R2.1, R2.3): 30 % of the
 * work area, which is the whole window in Top mode (placement.rs makes it that tall).
 */
function setupSnow(W, H) {
  const bh = bulbHeight(config.bulb);
  const maxDepth = config.mode === 'full' ? H * CONFIG.snow.maxDepth : H;
  snow.setSources(snowSources(layout.bulbs, config.mode, bh), { width: W, maxDepth, bulbHeight: bh });
  snow.setSpawning(appearance.snow && !paused);
  const biggest = CONFIG.snow.size[1] * bh;
  snowBand = { x: 0, y: 0, w: W, h: Math.min(H, maxDepth + biggest) };
  snowSprites = images ? makeSnowSprites(biggest) : null;
}

function makeSnowSprites(size) {
  const px = Math.max(4, Math.ceil(size * dpr));
  const flakes = SNOW_ART.map((a) => {
    const c = document.createElement('canvas');
    c.height = px;
    c.width = Math.max(1, Math.round((px * a.w) / a.h));
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(images.get(a.file), 0, 0, c.width, c.height);
    return c;
  });
  const dot = document.createElement('canvas');
  dot.width = dot.height = 32;
  const g = dot.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return { flakes, dot };
}

/** The falling snowflakes, under the bulbs (010 R4.3). */
function drawSnow() {
  if (!snowSprites) return;
  ctx.imageSmoothingQuality = 'high';
  for (const f of snow.flakes) {
    if (f.alpha <= 0.003) continue;
    ctx.globalAlpha = f.alpha;
    if (f.dot) {
      const d = f.size * 1.4;
      ctx.drawImage(snowSprites.dot, f.x - d / 2, f.y - d / 2, d, d);
      continue;
    }
    const img = snowSprites.flakes[f.variant % snowSprites.flakes.length];
    const h = f.size;
    const w = (h * img.width) / img.height;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/** The active effect (005) and its context. */
function effect() {
  return EFFECTS[config.effect] ?? EFFECTS.alternate;
}

/** Brightness of bulb i at time t, including a pause, speed or effect transition. */
function bulbBrightness(i, t) {
  const live = paused ? 1 : effect().brightness(i, layout.bulbs.length, t, config.animation);
  if (!fadeFrom) return live;
  const from = fadeFrom[i] ?? 1;
  return from + (live - from) * ease((t - fadeStart) / fadeDuration);
}

/** Draws one frame. Only the edge bands are cleared and redrawn (004 design §3). */
function draw(t) {
  if (!layout) return;
  snow.step(snowTime ? t - snowTime : 0);
  snowTime = t;
  // While snow falls (and one frame after, to clear its last flakes) the snow
  // area is redrawn too; in Top mode it is the whole window anyway.
  const snowy = snow.active || snowDrawn;
  snowDrawn = snow.active;
  const bands = snowy && config.mode === 'full' ? [snowBand, ...layout.bands] : layout.bands;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const r of bands) {
    const [x, y, w, h] = [r.x * dpr, r.y * dpr, r.w * dpr, r.h * dpr].map(Math.round);
    ctx.clearRect(x, y, w, h);
    ctx.drawImage(cableLayer, x, y, w, h, x, y, w, h);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (snow.active) drawSnow();
  layout.bulbs.forEach((b, i) => {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    renderer.draw(ctx, b.colorIndex, bulbBrightness(i, t), b.styleIndex);
    ctx.restore();
  });
  window.__COZY_FRAMES__++;
}

/**
 * Decides when the next frame is needed (001 R6): every frame while something
 * changes, a timer until the next fade during holds, nothing once paused.
 */
function schedule() {
  cancelAnimationFrame(rafId);
  clearTimeout(timerId);
  rafId = timerId = 0;
  if (!layout) return;
  const t = Date.now();
  if (fadeFrom && t - fadeStart >= fadeDuration) fadeFrom = null;
  // A fade in progress, or snow falling (010 R4.2): every frame, capped at 30 fps.
  if (fadeFrom || snow.active || snowDrawn) {
    rafId = requestAnimationFrame(tick);
    return;
  }
  if (paused) return; // settled and fully lit: no frames until resume or resize (001 R6.2)
  const next = effect().nextChangeAt(t, config.animation);
  if (next === Infinity) return; // Steady: nothing changes
  if (next - t > frameInterval) {
    // Alternate holding still: sleep until the next fade (001 R6).
    timerId = setTimeout(() => (rafId = requestAnimationFrame(tick)), next - t);
  } else {
    rafId = requestAnimationFrame(tick);
  }
}

/** Frame callback, capped at CONFIG.maxFps (001 R6.1): early frames are skipped. */
function tick(now) {
  rafId = 0;
  if (now - lastFrame < frameInterval - 1) {
    rafId = requestAnimationFrame(tick);
    return;
  }
  lastFrame = now;
  draw(Date.now());
  schedule();
}

/** Starts a smooth transition from the current brightness of every bulb. */
function startTransition(duration) {
  const t = Date.now();
  fadeFrom = layout ? layout.bulbs.map((_, i) => bulbBrightness(i, t)) : null;
  fadeStart = t;
  fadeDuration = duration;
}

/** Pause or resume: fade from the current brightness to the new target (001 R4.4). */
function setPaused(value) {
  if (value === paused) return;
  startTransition(config.animation.fade);
  paused = value;
  snow.setSpawning(appearance.snow && !paused); // 010 R3.1: the falling ones finish
  schedule();
}

/** New appearance from the tray (004 R1.2, 006 R5.1). */
function setAppearance(next) {
  const prev = appearance;
  appearance = normalizeAppearance(next);
  const geometryOrSprites = ['size', 'mode', 'theme', 'bulbsPerArc', 'glow', 'bulbStyle', 'ornaments', 'ornamentSeed', 'snow']
    .some((k) => prev[k] !== appearance[k]);
  if (geometryOrSprites) {
    relayout();
  } else if (prev.speed !== appearance.speed || prev.effect !== appearance.effect) {
    // Smoothly into the new rhythm or effect (006 R3.2, 005 R1.1).
    startTransition(SWITCH_FADE);
    config = appearanceConfig(CONFIG, appearance);
    schedule();
  }
}

addEventListener('resize', relayout);

/** Display scale changes (e.g. moving between 100% and 200%) may not fire `resize` (001 T4.2). */
function watchScale() {
  const query = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
  query.addEventListener('change', () => {
    relayout();
    watchScale();
  }, { once: true });
}
watchScale();

const events = window.__TAURI__?.event;
if (events) {
  events.listen('animation:paused', (e) => setPaused(Boolean(e.payload?.paused)));
  events.listen('garland:appearance', (e) => setAppearance(e.payload ?? {}));
}

relayout();
