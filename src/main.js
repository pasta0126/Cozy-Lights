// Entry point: canvas sizing, layout, animation loop and events from the tray
// (design §5, §6, §13).

import { CONFIG, DEFAULT_SIZE, scaledConfig } from './config.js';
import { layoutGarland, arcControlPoint } from './garland.js';
import { ProceduralBulbRenderer } from './bulbs.js';
import { brightness, isHolding, nextChangeAt, transition, isSettled } from './animation.js';

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('garland'));
const ctx = canvas.getContext('2d');
const anim = CONFIG.animation;
const frameInterval = 1000 / CONFIG.maxFps;

// Initial state from Rust (design §6); defaults when opened outside the app.
const initial = window.__COZY__ ?? {};
let size = initial.size ?? DEFAULT_SIZE;
let paused = Boolean(initial.paused);

let config = scaledConfig(CONFIG, size);
let renderer = new ProceduralBulbRenderer(config.bulb);
let preparedFor = ''; // `${size}@${dpr}` the renderer's sprites were made for
let dpr = 1;
let layout = null;
/** Pre-rendered cable layer, regenerated only on relayout. */
let cableLayer = null;

/** Pause/resume in progress: per-bulb brightness when it started. */
let fadeFrom = null;
let fadeStart = 0;

let rafId = 0;
let timerId = 0;
let lastFrame = 0;
/** Frames drawn, for checking that nothing is drawn while paused (T3.3). */
window.__COZY_FRAMES__ = 0;

/** Recomputes everything that depends on the window size, display scale or garland size. */
async function relayout() {
  dpr = window.devicePixelRatio || 1;
  config = scaledConfig(CONFIG, size);
  const key = `${size}@${dpr}`;
  if (key !== preparedFor) {
    renderer = new ProceduralBulbRenderer(config.bulb);
    await renderer.prepare(config.palette, dpr);
    preparedFor = key;
  }
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  if (!canvas.width || !canvas.height) {
    // Not sized yet (e.g. a window that was just created): wait for `resize`.
    layout = null;
    return;
  }
  layout = layoutGarland(innerWidth, config);
  cableLayer = renderCable(layout);
  draw(Date.now());
  schedule();
}

function renderCable({ arcs, anchors }) {
  const layer = document.createElement('canvas');
  layer.width = canvas.width;
  layer.height = canvas.height;
  const c = layer.getContext('2d');
  c.scale(dpr, dpr);
  c.strokeStyle = config.cableColor;
  c.lineWidth = config.cableWidth;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(arcs[0].x0, config.anchorY);
  for (const arc of arcs) {
    const cp = arcControlPoint(arc, config);
    c.quadraticCurveTo(cp.x, cp.y, arc.x1, config.anchorY);
  }
  c.stroke();
  // Small hooks at the anchor points.
  c.fillStyle = config.cableColor;
  const r = config.cableWidth * 1.25;
  for (const a of anchors) {
    c.beginPath();
    c.arc(Math.min(Math.max(a.x, r), innerWidth - r), a.y, r, 0, Math.PI * 2);
    c.fill();
  }
  return layer;
}

/** Brightness of bulb i at time t, including a pause/resume transition. */
function bulbBrightness(i, t) {
  const live = paused ? 1 : brightness(i, t, anim);
  if (!fadeFrom) return live;
  return transition(fadeFrom[i] ?? 1, live, t, fadeStart, anim);
}

function draw(t) {
  if (!layout) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(cableLayer, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  layout.bulbs.forEach((b, i) => {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    renderer.draw(ctx, b.colorIndex, bulbBrightness(i, t));
    ctx.restore();
  });
  window.__COZY_FRAMES__++;
}

/**
 * Decides when the next frame is needed (R6): every frame while something
 * changes, a timer until the next fade during holds, nothing once paused.
 */
function schedule() {
  cancelAnimationFrame(rafId);
  clearTimeout(timerId);
  rafId = timerId = 0;
  if (!layout) return;
  const t = Date.now();
  if (fadeFrom && isSettled(t, fadeStart, anim)) fadeFrom = null;
  if (fadeFrom) {
    rafId = requestAnimationFrame(tick);
  } else if (paused) {
    // Settled and fully lit: no more frames until resume or resize (R6.2).
  } else if (isHolding(t, anim)) {
    timerId = setTimeout(() => (rafId = requestAnimationFrame(tick)), nextChangeAt(t, anim) - t);
  } else {
    rafId = requestAnimationFrame(tick);
  }
}

/** Frame callback, capped at CONFIG.maxFps (R6.1): early frames are skipped. */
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

/** Pause or resume: fade from the current brightness to the new target (R4.4). */
function setPaused(value) {
  if (value === paused) return;
  const t = Date.now();
  fadeFrom = layout ? layout.bulbs.map((_, i) => bulbBrightness(i, t)) : null;
  fadeStart = t;
  paused = value;
  schedule();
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
  events.listen('garland:size', (e) => {
    size = e.payload?.size ?? DEFAULT_SIZE;
    relayout();
  });
}

relayout();
