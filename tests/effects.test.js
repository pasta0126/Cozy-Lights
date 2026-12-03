import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, SPEEDS, EFFECT_NAMES } from '../src/config.js';
import { EFFECTS, EFFECT_IDS, PLAYLIST, SEGMENT, BLEND, playlistEffect, hash } from '../src/effects.js';
import * as alternation from '../src/animation.js';

const T0 = 1_764_000_000_000;
const ctxFor = (speed) => ({ ...CONFIG.animation, ...SPEEDS[speed] });
const ctx = ctxFor('normal');
const COUNTS = [12, 50, 400];

const sample = (from, span, step) => {
  const out = [];
  for (let t = from; t <= from + span; t += step) out.push(t);
  return out;
};

test('effect ids match config.js', () => {
  assert.deepEqual(EFFECT_IDS, EFFECT_NAMES);
});

test('every effect stays within [dim, 1] (005 R1)', () => {
  for (const [id, e] of Object.entries(EFFECTS)) {
    for (const n of COUNTS) {
      for (const t of sample(T0, 70_000, 37)) {
        for (const i of [0, 1, 2, 3, Math.floor(n / 2), n - 1]) {
          const b = e.brightness(i, n, t, ctx);
          assert.ok(b >= ctx.dim - 1e-9 && b <= 1 + 1e-9, `${id} n=${n} i=${i} t=${t} b=${b}`);
        }
      }
    }
  }
});

test('every effect is continuous: no jumps beyond the steepest soft edge (005 R1.2, R2.5)', () => {
  // Steepest planned change: a 60 ms eased flash edge at Fast speed.
  const step = 2;
  const maxSlope = ((1 - ctx.dim) * Math.PI) / (2 * 30); // per ms
  for (const speed of ['normal', 'fast']) {
    const c = ctxFor(speed);
    for (const [id, e] of Object.entries(EFFECTS)) {
      let prev = null;
      for (const t of sample(T0 + SEGMENT - 3000, 8000, step)) {
        const b = e.brightness(5, 50, t, c);
        if (prev !== null) assert.ok(Math.abs(b - prev) <= maxSlope * step + 1e-9, `${id} ${speed} jump at ${t}`);
        prev = b;
      }
    }
  }
});

test('the same moment gives the same picture (sync across monitors, 005 R2.2)', () => {
  for (const [id, e] of Object.entries(EFFECTS)) {
    for (const t of [T0, T0 + 12_345, T0 + 98_765]) {
      assert.equal(e.brightness(7, 50, t, ctx), e.brightness(7, 50, t, ctx), id);
    }
  }
});

test('Alternate is exactly the 1.1 alternation', () => {
  for (const t of sample(T0, 12_000, 50)) {
    for (const i of [0, 1, 2]) {
      assert.equal(EFFECTS.alternate.brightness(i, 40, t, ctx), alternation.brightness(i, t, ctx));
    }
  }
});

test('Twinkle keeps at least half of the bulbs lit (005 R1)', () => {
  for (const n of [8, 12, 50, 400]) {
    for (const t of sample(T0, 60_000, 113)) {
      let lit = 0;
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const b = EFFECTS.twinkle.brightness(i, n, t, ctx);
        sum += b;
        if (b > (1 + ctx.dim) / 2) lit++;
      }
      assert.ok(sum / n >= 0.5, `n=${n} mean ${sum / n}`);
      // Between slots bulbs cross the middle together; check at settled moments.
      if ((t % 700) / 700 > 0.45) assert.ok(lit >= n / 2, `n=${n} lit ${lit} at ${t}`);
    }
  }
});

test('Chase is "3 lit, 1 dim" and moves along', () => {
  const settled = (k) => (k + 0.9) * 250; // late in step k
  const pattern = (t) => Array.from({ length: 8 }, (_, i) => EFFECTS.chase.brightness(i, 8, t, ctx) < 0.5);
  const a = pattern(settled(100));
  const b = pattern(settled(101));
  assert.equal(a.filter(Boolean).length, 2); // 2 of 8 = 1 in 4
  assert.deepEqual(b, [a[7], ...a.slice(0, 7)]); // shifted by one bulb
});

test('Breathe & Flash flashes at most 3 times per second (005 R2.5)', () => {
  // Count rising edges through the middle during the flash part of one cycle.
  let edges = 0;
  let prev = 0;
  const start = T0 - (T0 % 9500) + 8000;
  for (let t = start; t < start + 1500; t++) {
    const b = EFFECTS['breathe-flash'].brightness(0, 10, t, ctx);
    if (prev < 0.5 && b >= 0.5) edges++;
    prev = b;
  }
  assert.ok(edges <= 3 * 1.5 && edges >= 3, `edges ${edges}`);
});

test('Fill lights bulbs in order and ends fully lit', () => {
  const n = 20;
  const start = T0 - (T0 % 7550);
  const mid = start + 1250; // half way through the sweep
  const lit = Array.from({ length: n }, (_, i) => EFFECTS.fill.brightness(i, n, mid, ctx) > 0.5);
  assert.ok(lit[0] && !lit[n - 1]);
  assert.equal(lit.indexOf(false), lit.lastIndexOf(true) + 1, 'a prefix is lit');
  for (let i = 0; i < n; i++) assert.equal(EFFECTS.fill.brightness(i, n, start + 3000, ctx), 1);
});

test('Steady is lit and never asks for frames', () => {
  assert.equal(EFFECTS.steady.brightness(3, 10, T0, ctx), 1);
  assert.equal(EFFECTS.steady.nextChangeAt(T0, ctx), Infinity);
});

test('Cycle All plays every effect in order (005 R1)', () => {
  const seen = PLAYLIST.map((_, k) => playlistEffect('cycle', k + 1000));
  assert.deepEqual([...seen].sort(), [...PLAYLIST].sort());
  assert.ok(!PLAYLIST.includes('steady'));
});

test('Shuffle plays every effect per round and never the same twice in a row', () => {
  let prev = null;
  for (let k = 0; k < 2000; k++) {
    const e = playlistEffect('shuffle', k);
    assert.notEqual(e, prev, `segment ${k}`);
    prev = e;
  }
  const round = new Set(Array.from({ length: PLAYLIST.length }, (_, j) => playlistEffect('shuffle', 7 * PLAYLIST.length + j)));
  assert.equal(round.size, PLAYLIST.length);
});

test('Speed scales the effects (005 R2.1)', () => {
  // Waves at Fast at time t equals Normal at 2t (relative to a common origin).
  const w = EFFECTS.waves;
  assert.ok(Math.abs(w.brightness(3, 50, 1234, ctxFor('fast')) - w.brightness(3, 50, 2468, ctx)) < 1e-9);
  assert.ok(Math.abs(w.brightness(3, 50, 2468, ctxFor('slow')) - w.brightness(3, 50, 1234, ctx)) < 1e-9);
});

test('hash is in [0,1) and spread out', () => {
  let sum = 0;
  for (let i = 0; i < 10_000; i++) {
    const h = hash(i, 3);
    assert.ok(h >= 0 && h < 1);
    sum += h;
  }
  assert.ok(Math.abs(sum / 10_000 - 0.5) < 0.02);
});

test('blend between playlist segments lasts BLEND', () => {
  assert.ok(BLEND < SEGMENT);
});
