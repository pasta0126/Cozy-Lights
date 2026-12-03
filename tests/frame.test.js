import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, SIZES, THEMES, BULBS_PER_ARC, appearanceConfig, bulbHeight } from '../src/config.js';
import { layoutFrame, layoutGarland, frameDepth } from '../src/garland.js';

const SCREENS = [
  [800, 600], [1280, 720], [1512, 944], [1920, 1040], [2560, 1400], [3840, 2120],
  [1040, 1920], // portrait
];
const cfgs = () => {
  const out = [];
  for (const size of Object.keys(SIZES)) {
    for (const bulbsPerArc of BULBS_PER_ARC) out.push(appearanceConfig(CONFIG, { size, bulbsPerArc }));
  }
  return out;
};

/** Bulb axis as a segment: from the socket to the tip, in screen coordinates. */
function axis(b, c) {
  const h = bulbHeight(c.bulb);
  return [b.x, b.y, b.x - h * Math.sin(b.angle), b.y + h * Math.cos(b.angle)];
}

function segDist([ax, ay, bx, by], [cx, cy, dx, dy]) {
  const pointSeg = (px, py, x1, y1, x2, y2) => {
    const vx = x2 - x1, vy = y2 - y1;
    const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / (vx * vx + vy * vy || 1)));
    return Math.hypot(px - x1 - t * vx, py - y1 - t * vy);
  };
  const cross = (x1, y1, x2, y2, x3, y3) => (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
  const d1 = cross(ax, ay, bx, by, cx, cy), d2 = cross(ax, ay, bx, by, dx, dy);
  const d3 = cross(cx, cy, dx, dy, ax, ay), d4 = cross(cx, cy, dx, dy, bx, by);
  if (d1 * d2 < 0 && d3 * d4 < 0) return 0;
  return Math.min(
    pointSeg(ax, ay, cx, cy, dx, dy), pointSeg(bx, by, cx, cy, dx, dy),
    pointSeg(cx, cy, ax, ay, bx, by), pointSeg(dx, dy, ax, ay, bx, by),
  );
}

test('no two bulbs overlap, at the corners or anywhere (004 R2.4, 006 R2.2)', () => {
  for (const c of cfgs()) {
    for (const [W, H] of SCREENS) {
      const segs = layoutFrame(W, H, c).bulbs.map((b) => axis(b, c));
      for (let i = 0; i < segs.length; i++) {
        for (let j = i + 1; j < segs.length; j++) {
          const d = segDist(segs[i], segs[j]);
          assert.ok(d >= c.bulb.glassWidth, `${W}x${H} bpa=${c.bulbsPerArc} ${i}/${j} d=${d.toFixed(1)}`);
        }
      }
    }
  }
});

test('Top mode bulbs do not overlap either', () => {
  for (const c of cfgs()) {
    for (const [W] of SCREENS) {
      const segs = layoutGarland(W, c).bulbs.map((b) => axis(b, c));
      for (let i = 1; i < segs.length; i++) assert.ok(segDist(segs[i - 1], segs[i]) >= c.bulb.glassWidth);
    }
  }
});

test('every bulb is inside the window, in an edge band, pointing to the center', () => {
  for (const c of cfgs()) {
    for (const [W, H] of SCREENS) {
      const depth = frameDepth(c);
      for (const b of layoutFrame(W, H, c).bulbs) {
        const [x1, y1, x2, y2] = axis(b, c);
        for (const [x, y] of [[x1, y1], [x2, y2]]) {
          assert.ok(x >= 0 && x <= W && y >= 0 && y <= H, `outside: ${x},${y}`);
        }
        const inBand = y2 <= depth || y2 >= H - depth || x2 <= depth || x2 >= W - depth;
        assert.ok(inBand, 'tip within an edge band');
        // The tip is closer to the center than the socket.
        const dc = (x, y) => Math.min(x, W - x, y, H - y);
        assert.ok(dc(x2, y2) > dc(x1, y1), 'points inward');
      }
    }
  }
});

test('the cable is one continuous closed path through the four corners', () => {
  const c = appearanceConfig(CONFIG, {});
  const W = 1920, H = 1040;
  const { cable, corners } = layoutFrame(W, H, c);
  assert.equal(cable[0].type, 'move');
  assert.equal(cable.filter((p) => p.type === 'move').length, 1);
  const end = cable.at(-1);
  assert.ok(Math.hypot(end.x - cable[0].x, end.y - cable[0].y) < 1e-9, 'closed');
  for (const corner of corners) {
    assert.ok(cable.some((p) => Math.hypot(p.x - corner.x, p.y - corner.y) < 1e-9), 'passes a corner');
  }
});

test('arcs on each edge are equal and bow toward the center', () => {
  const c = appearanceConfig(CONFIG, {});
  const W = 1920, H = 1040;
  const quads = layoutFrame(W, H, c).cable.filter((p) => p.type === 'quad');
  for (const q of quads) {
    const inward = Math.min(q.cx, W - q.cx, q.cy, H - q.cy);
    assert.ok(Math.abs(inward - (c.anchorY + 2 * c.sag)) < 1e-9, 'control point 2·sag inside');
  }
});

test('no adjacent bulbs share a color, also where the frame closes (multi-color themes)', () => {
  for (const [id, palette] of Object.entries(THEMES)) {
    if (palette.length < 2) continue;
    for (const bulbsPerArc of BULBS_PER_ARC) {
      const c = appearanceConfig(CONFIG, { theme: id, bulbsPerArc });
      for (const [W, H] of SCREENS) {
        const { bulbs } = layoutFrame(W, H, c);
        for (let i = 1; i < bulbs.length; i++) assert.notEqual(bulbs[i].colorIndex, bulbs[i - 1].colorIndex);
        // Closing pair: guaranteed with 3+ colors, or with an even count of bulbs.
        if (palette.length >= 3 || bulbs.length % 2 === 0) {
          assert.notEqual(bulbs.at(-1).colorIndex, bulbs[0].colorIndex, `${id} ${W}x${H} bpa=${bulbsPerArc}`);
        }
      }
    }
  }
});

test('Top mode output is the same as 1.0 (004 R2.6)', () => {
  const c = appearanceConfig(CONFIG, {});
  const { bulbs, arcs } = layoutGarland(1920, c);
  assert.equal(arcs.length, 9);
  assert.equal(bulbs.length, 36);
  assert.ok(Math.abs(arcs[0].x1 - 1920 / 9) < 1e-9);
  assert.equal(bulbs[0].x, (0.5 / 4) * (1920 / 9));
});
