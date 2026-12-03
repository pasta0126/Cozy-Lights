// About window (009): mini garland, gentle snow, version, links.

import { CONFIG, appearanceConfig, normalizeAppearance } from './config.js';
import { layoutGarland, arcControlPoint } from './garland.js';
import { ProceduralBulbRenderer } from './bulbs.js';
import { EFFECTS } from './effects.js';

const tauri = window.__TAURI__;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const FRAME = 1000 / 30;

// ---- Mini garland: the user's colors, glow and effect, at Small size -------
const garlandCanvas = /** @type {HTMLCanvasElement} */ (document.getElementById('mini-garland'));
let appearance = normalizeAppearance({ ...(window.__COZY__ ?? {}), size: 'small', mode: 'top', bulbsPerArc: 4 });
let mini = null;

async function prepareGarland() {
  const dpr = window.devicePixelRatio || 1;
  const w = garlandCanvas.clientWidth;
  const h = garlandCanvas.clientHeight;
  garlandCanvas.width = Math.round(w * dpr);
  garlandCanvas.height = Math.round(h * dpr);
  const config = { ...appearanceConfig(CONFIG, appearance), arcWidth: 90 };
  const renderer = new ProceduralBulbRenderer(config.bulb);
  await renderer.prepare(config.palette, dpr, { glow: config.glow });
  mini = { config, renderer, dpr, layout: layoutGarland(w, config) };
}

function drawGarland(t) {
  if (!mini) return;
  const { config, renderer, dpr, layout } = mini;
  const ctx = garlandCanvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, garlandCanvas.width, garlandCanvas.height);
  ctx.strokeStyle = config.cableColor;
  ctx.lineWidth = config.cableWidth;
  ctx.beginPath();
  ctx.moveTo(0, config.anchorY);
  for (const arc of layout.arcs) {
    const cp = arcControlPoint(arc, config);
    ctx.quadraticCurveTo(cp.x, cp.y, arc.x1, config.anchorY);
  }
  ctx.stroke();
  const effect = EFFECTS[config.effect] ?? EFFECTS.alternate;
  layout.bulbs.forEach((b, i) => {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    const lit = reduceMotion.matches ? 1 : effect.brightness(i, layout.bulbs.length, t, config.animation);
    renderer.draw(ctx, b.colorIndex, lit);
    ctx.restore();
  });
}

// ---- Snow --------------------------------------------------------------------
const snowCanvas = /** @type {HTMLCanvasElement} */ (document.getElementById('snow'));
const flakes = Array.from({ length: 40 }, (_, i) => ({
  x: Math.random(),
  y: Math.random(),
  r: 0.8 + Math.random() * 1.8,
  speed: 0.012 + Math.random() * 0.02, // fraction of the height per second
  drift: Math.random() * Math.PI * 2,
  alpha: 0.35 + Math.random() * 0.5,
  i,
}));

function drawSnow(dt) {
  const dpr = window.devicePixelRatio || 1;
  const w = snowCanvas.clientWidth;
  const h = snowCanvas.clientHeight;
  if (snowCanvas.width !== Math.round(w * dpr)) {
    snowCanvas.width = Math.round(w * dpr);
    snowCanvas.height = Math.round(h * dpr);
  }
  const ctx = snowCanvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (reduceMotion.matches) return;
  for (const f of flakes) {
    f.y += (f.speed * dt) / 1000;
    f.drift += dt / 1600;
    if (f.y > 1.02) {
      f.y = -0.02;
      f.x = Math.random();
    }
    const x = f.x * w + Math.sin(f.drift + f.i) * 8;
    ctx.globalAlpha = f.alpha;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, f.y * h, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- Loop: ≤ 30 fps, stops while hidden -------------------------------------
let last = performance.now();
let lastFrame = 0;
function loop(now) {
  if (document.visibilityState === 'visible') {
    if (now - lastFrame >= FRAME - 1) {
      drawSnow(Math.min(100, now - last));
      drawGarland(Date.now());
      last = now;
      lastFrame = now;
    }
  } else {
    last = now;
  }
  requestAnimationFrame(loop);
}

// ---- Version, links, closing ---------------------------------------------------
async function showVersion() {
  const el = document.getElementById('version');
  try {
    const v = tauri ? await tauri.app.getVersion() : 'dev';
    el.textContent = `Version ${v}`;
  } catch {
    el.textContent = '';
  }
}

const FALLBACK_URLS = {
  github: 'https://github.com/pasta0126/Cozy-Lights',
  issues: 'https://github.com/pasta0126/Cozy-Lights/issues/new/choose',
  coffee: 'https://buymeacoffee.com/pasta0126',
};

for (const button of document.querySelectorAll('[data-link]')) {
  button.addEventListener('click', async () => {
    const link = button.getAttribute('data-link');
    try {
      await tauri.core.invoke('open_link', { link });
      document.getElementById('fallback').hidden = true;
    } catch {
      // Browser could not be opened: show the address to copy (009 R3.2).
      const input = /** @type {HTMLInputElement} */ (document.getElementById('fallback-url'));
      input.value = FALLBACK_URLS[link] ?? '';
      document.getElementById('fallback').hidden = false;
      input.select();
    }
  });
}

function close() {
  tauri?.window.getCurrentWindow().close();
}
document.getElementById('close').addEventListener('click', close);
document.getElementById('done').addEventListener('click', close);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') close();
});

// Follow appearance changes made in the tray while the window is open.
tauri?.event.listen('garland:appearance', async (e) => {
  appearance = normalizeAppearance({ ...e.payload, size: 'small', mode: 'top', bulbsPerArc: 4 });
  await prepareGarland();
});

showVersion();
prepareGarland().then(() => requestAnimationFrame(loop));
