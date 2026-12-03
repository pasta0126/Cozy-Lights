// Snowfall (010 design §5).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { CONFIG, appearanceConfig, normalizeAppearance, bulbHeight } from '../src/config.js';
import { layoutFrame, layoutGarland } from '../src/garland.js';
import { Snowfall, snowSources } from '../src/snow.js';

/** Deterministic random (mulberry32). */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 1920;
const H = 1080;

function snowfall(seed = 1, appearance = {}) {
  const config = appearanceConfig(CONFIG, appearance);
  const bh = bulbHeight(config.bulb);
  const { bulbs } = layoutGarland(W, config);
  const s = new Snowfall(CONFIG.snow, { random: seeded(seed) });
  s.setSources(snowSources(bulbs, 'top', bh), { width: W, maxDepth: H * CONFIG.snow.maxDepth, bulbHeight: bh });
  return { s, bh };
}

/** Runs the snow for `seconds` at 30 fps, calling `each` after every step. */
function run(s, seconds, each = () => {}) {
  for (let i = 0; i < seconds * 30; i++) {
    s.step(1000 / 30);
    each(s.flakes);
  }
}

test('nothing is ever visible below 30 % of the screen; alpha stays in [0, 1] (R2.3)', () => {
  const { s } = snowfall(1);
  s.setSpawning(true);
  run(s, 120, (flakes) => {
    for (const f of flakes) {
      assert.ok(f.alpha >= 0 && f.alpha <= 1);
      if (f.y >= H * CONFIG.snow.maxDepth) assert.equal(f.alpha, 0);
    }
  });
});

test('a calm, steady density, never above the limit (R2.5)', () => {
  const { s } = snowfall(2);
  s.setSpawning(true);
  const counts = [];
  run(s, 300, (flakes) => {
    counts.push(flakes.length);
    assert.ok(flakes.length <= CONFIG.snow.max);
  });
  // Average flakes alive once settled: rate × width × lifetime, a few per arc.
  const settled = counts.slice(60 * 30);
  const avg = settled.reduce((a, b) => a + b, 0) / settled.length;
  const arcs = W / CONFIG.arcWidth / 0.7; // Medium arcs
  assert.ok(avg / arcs > 1 && avg / arcs < 6, `flakes per arc: ${(avg / arcs).toFixed(2)}`);
});

test('the same density at every size (R2.5)', () => {
  const per = (size) => {
    const { s } = snowfall(3, { size });
    s.setSpawning(true);
    let total = 0;
    let n = 0;
    run(s, 200, (f) => { if (n++ > 60 * 30) total += f.length; });
    return total;
  };
  const small = per('small');
  const large = per('large');
  assert.ok(Math.abs(small - large) / large < 0.35, `${small} vs ${large}`);
});

test('turning it off (or pausing) lets the snow fade out, then nothing is active (R1.2, R3.1)', () => {
  const { s } = snowfall(4);
  s.setSpawning(true);
  run(s, 30);
  assert.ok(s.flakes.length > 0);
  s.setSpawning(false);
  run(s, 120);
  assert.equal(s.flakes.length, 0);
  assert.equal(s.active, false);
});

test('flakes are varied and smaller ones fall slower on average (R2.2)', () => {
  const { s, bh } = snowfall(5);
  s.setSpawning(true);
  run(s, 60);
  const live = s.live;
  const sizes = live.map((f) => f.size / bh);
  assert.ok(Math.min(...sizes) >= CONFIG.snow.size[0] - 1e-9 && Math.max(...sizes) <= CONFIG.snow.size[1] + 1e-9);
  const small = live.filter((f) => f.size / bh < 0.3);
  const big = live.filter((f) => f.size / bh >= 0.3);
  const mean = (a) => a.reduce((x, f) => x + f.speed, 0) / a.length;
  assert.ok(mean(small) < mean(big));
  assert.ok(live.some((f) => f.spin > 0) && live.some((f) => f.spin < 0));
  assert.ok(live.some((f) => f.dot) && live.some((f) => !f.dot));
});

test('a long pause between frames does not make the snow jump', () => {
  const { s } = snowfall(6);
  s.setSpawning(true);
  run(s, 10);
  const before = new Map(s.live.map((f) => [f, f.y]));
  s.step(10_000);
  const most = CONFIG.snow.speed[1] * 1.2 * (CONFIG.snow.maxStep / 1000) + 1e-9;
  for (const f of s.live) {
    if (before.has(f)) assert.ok(f.y - before.get(f) <= most);
  }
  assert.ok(s.live.length <= before.size + Math.ceil((CONFIG.snow.rate * W) / 1000 * (CONFIG.snow.maxStep / 1000)));
});

test('in All Edges mode snow starts only at the top edge (R2.1)', () => {
  const config = appearanceConfig(CONFIG, { mode: 'full' });
  const bh = bulbHeight(config.bulb);
  const { bulbs } = layoutFrame(W, H, config);
  const sources = snowSources(bulbs, 'full', bh);
  assert.ok(sources.length > 5);
  for (const p of sources) assert.ok(p.y < config.anchorY + config.sag + 2 * bh, `y = ${p.y}`);
});

test('snow setting: off by default; depth matches placement.rs', () => {
  assert.equal(normalizeAppearance({}).snow, false);
  assert.equal(normalizeAppearance({ snow: 'yes' }).snow, false);
  assert.equal(normalizeAppearance({ snow: true }).snow, true);
  const rs = readFileSync(fileURLToPath(new URL('../src-tauri/src/placement.rs', import.meta.url)), 'utf8');
  const m = rs.match(/SNOW_DEPTH: f64 = ([\d.]+);/);
  assert.equal(Number(m[1]), CONFIG.snow.maxDepth);
});
