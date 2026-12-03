import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, bulbHeight } from '../src/config.js';
import { layoutGarland, cableY, arcControlPoint } from '../src/garland.js';

const WIDTHS = [300, 1280, 1512, 1920, 2560, 3840];
const EPS = 1e-9;

test('arc count follows round(W / arcWidth) and all arcs are equal', () => {
  for (const W of WIDTHS) {
    const { arcs } = layoutGarland(W, CONFIG);
    assert.equal(arcs.length, Math.max(1, Math.round(W / CONFIG.arcWidth)), `W=${W}`);
    const w0 = arcs[0].x1 - arcs[0].x0;
    for (const arc of arcs) assert.ok(Math.abs(arc.x1 - arc.x0 - w0) < EPS, `W=${W}`);
    for (let i = 1; i < arcs.length; i++) assert.ok(Math.abs(arcs[i].x0 - arcs[i - 1].x1) < EPS);
  }
});

test('very narrow strips still get one arc', () => {
  assert.equal(layoutGarland(100, CONFIG).arcs.length, 1);
});

test('anchors sit at both ends of the strip', () => {
  for (const W of WIDTHS) {
    const { anchors, arcs } = layoutGarland(W, CONFIG);
    assert.equal(anchors.length, arcs.length + 1);
    assert.equal(anchors[0].x, 0);
    assert.ok(Math.abs(anchors.at(-1).x - W) < EPS, `W=${W}`);
    for (const a of anchors) assert.equal(a.y, CONFIG.anchorY);
  }
});

test('each arc carries bulbsPerArc bulbs', () => {
  for (const bulbsPerArc of [3, 4, 5, 6]) {
    const cfg = { ...CONFIG, bulbsPerArc };
    const { arcs, bulbs } = layoutGarland(1920, cfg);
    assert.equal(bulbs.length, arcs.length * bulbsPerArc);
  }
});

test('bulbs are symmetric within each arc and tilt with the cable', () => {
  for (const bulbsPerArc of [3, 4, 5]) {
    const cfg = { ...CONFIG, bulbsPerArc };
    const { arcs, bulbs } = layoutGarland(1920, cfg);
    arcs.forEach((arc, i) => {
      const own = bulbs.slice(i * bulbsPerArc, (i + 1) * bulbsPerArc);
      const mid = (arc.x0 + arc.x1) / 2;
      for (let k = 0; k < bulbsPerArc; k++) {
        const a = own[k];
        const b = own[bulbsPerArc - 1 - k];
        assert.ok(Math.abs(a.x - mid - (mid - b.x)) < 1e-6, 'mirrored x');
        assert.ok(Math.abs(a.y - b.y) < 1e-6, 'same height');
        assert.ok(Math.abs(a.angle + b.angle) < 1e-9, 'opposite tilt');
        assert.ok(a.x > arc.x0 && a.x < arc.x1, 'no bulb on an anchor');
      }
      // Left half slopes down (positive angle, y grows downward); tilt shrinks toward the middle.
      for (let k = 0; k < Math.floor(bulbsPerArc / 2); k++) {
        assert.ok(own[k].angle > 0);
        if (k > 0) assert.ok(Math.abs(own[k].angle) < Math.abs(own[k - 1].angle));
      }
      if (bulbsPerArc % 2 === 1) assert.ok(Math.abs(own[(bulbsPerArc - 1) / 2].angle) < EPS);
    });
  }
});

test('bulbs hang on the cable', () => {
  const { arcs, bulbs } = layoutGarland(1920, CONFIG);
  const arc = arcs[0];
  const a = arc.x1 - arc.x0;
  for (const b of bulbs.slice(0, CONFIG.bulbsPerArc)) {
    assert.ok(Math.abs(b.y - cableY((b.x - arc.x0) / a, CONFIG)) < EPS);
  }
});

test('the Bézier control point reproduces the parabola', () => {
  const { arcs } = layoutGarland(1920, CONFIG);
  const arc = arcs[1];
  const c = arcControlPoint(arc, CONFIG);
  for (const t of [0.1, 0.25, 0.5, 0.8]) {
    const by = (1 - t) ** 2 * CONFIG.anchorY + 2 * (1 - t) * t * c.y + t * t * CONFIG.anchorY;
    const bx = (1 - t) ** 2 * arc.x0 + 2 * (1 - t) * t * c.x + t * t * arc.x1;
    assert.ok(Math.abs(by - cableY(t, CONFIG)) < 1e-9);
    assert.ok(Math.abs(bx - (arc.x0 + t * (arc.x1 - arc.x0))) < 1e-9);
  }
});

test('no two adjacent bulbs share a color', () => {
  for (const W of WIDTHS) {
    const { bulbs } = layoutGarland(W, CONFIG);
    for (let i = 1; i < bulbs.length; i++) {
      assert.notEqual(bulbs[i].colorIndex, bulbs[i - 1].colorIndex, `W=${W} i=${i}`);
    }
    for (const b of bulbs) assert.ok(b.colorIndex >= 0 && b.colorIndex < CONFIG.palette.length);
  }
});

test('everything fits within the strip height (vertical budget)', () => {
  const { bulb } = CONFIG;
  const h = bulbHeight(bulb);
  for (const W of WIDTHS) {
    for (const b of layoutGarland(W, CONFIG).bulbs) {
      // Lowest point of the rotated bulb, plus its glow.
      const bottom = b.y + h * Math.cos(b.angle) + (bulb.glassWidth / 2) * Math.abs(Math.sin(b.angle));
      assert.ok(bottom + bulb.glow <= CONFIG.stripHeight, `W=${W} bottom=${bottom}`);
    }
  }
});
