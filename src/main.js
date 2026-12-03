// Entry point: canvas sizing, layout and drawing (design §5).

import { CONFIG } from './config.js';
import { layoutGarland, arcControlPoint } from './garland.js';
import { ProceduralBulbRenderer } from './bulbs.js';

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('garland'));
const ctx = canvas.getContext('2d');
const renderer = new ProceduralBulbRenderer(CONFIG.bulb);

let dpr = 0;
let layout = null;
/** Pre-rendered cable layer, regenerated only on resize. */
let cableLayer = null;

/** Recomputes everything that depends on the window size or display scale. */
async function relayout() {
  const newDpr = window.devicePixelRatio || 1;
  if (newDpr !== dpr) {
    dpr = newDpr;
    await renderer.prepare(CONFIG.palette, dpr);
  }
  const w = innerWidth;
  const h = innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  layout = layoutGarland(w, CONFIG);
  cableLayer = renderCable(layout, w, h);
  draw();
}

function renderCable({ arcs, anchors }, w, h) {
  const layer = document.createElement('canvas');
  layer.width = canvas.width;
  layer.height = canvas.height;
  const c = layer.getContext('2d');
  c.scale(dpr, dpr);
  c.strokeStyle = CONFIG.cableColor;
  c.lineWidth = CONFIG.cableWidth;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(arcs[0].x0, CONFIG.anchorY);
  for (const arc of arcs) {
    const cp = arcControlPoint(arc, CONFIG);
    c.quadraticCurveTo(cp.x, cp.y, arc.x1, CONFIG.anchorY);
  }
  c.stroke();
  // Small hooks at the anchor points.
  c.fillStyle = CONFIG.cableColor;
  for (const a of anchors) {
    c.beginPath();
    c.arc(Math.min(Math.max(a.x, CONFIG.cableWidth), w - CONFIG.cableWidth), a.y, CONFIG.cableWidth * 1.25, 0, Math.PI * 2);
    c.fill();
  }
  return layer;
}

/** Draws one frame. For now every bulb is fully lit (T2.4); twinkle comes in Phase 3. */
function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(cableLayer, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const b of layout.bulbs) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    renderer.draw(ctx, b.colorIndex, 1);
    ctx.restore();
  }
}

addEventListener('resize', relayout);
relayout();
