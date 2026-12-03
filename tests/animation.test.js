import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import {
  phase, brightness, isHolding, nextChangeAt, transition, isSettled, cycleLength, ease,
} from '../src/animation.js';

const cfg = CONFIG.animation;
const T0 = 1_764_000_000_000; // a wall-clock-like time
const samples = (from, to, step) => {
  const out = [];
  for (let t = from; t <= to; t += step) out.push(t);
  return out;
};
const SAMPLES = samples(T0, T0 + 3 * cycleLength(cfg), 7);

test('even and odd groups are always complementary (R4.2)', () => {
  for (const t of SAMPLES) {
    const sum = brightness(0, t, cfg) + brightness(1, t, cfg);
    assert.ok(Math.abs(sum - (1 + cfg.dim)) < 1e-9, `t=${t}`);
  }
});

test('bulbs of the same parity share brightness', () => {
  for (const t of SAMPLES.slice(0, 200)) {
    assert.equal(brightness(0, t, cfg), brightness(6, t, cfg));
    assert.equal(brightness(1, t, cfg), brightness(9, t, cfg));
  }
});

test('brightness stays within [dim, 1] and changes continuously', () => {
  // Max slope of the eased fade: (1 - dim) · π / (2 · fade) per ms.
  const step = 7;
  const maxJump = ((1 - cfg.dim) * Math.PI) / (2 * cfg.fade) * step + 1e-9;
  let prev = brightness(0, SAMPLES[0], cfg);
  for (const t of SAMPLES) {
    const b = brightness(0, t, cfg);
    assert.ok(b >= cfg.dim - 1e-12 && b <= 1 + 1e-12, `t=${t} b=${b}`);
    assert.ok(Math.abs(b - prev) <= maxJump, `jump at t=${t}`);
    prev = b;
  }
});

test('the groups really alternate: each is fully lit and fully dim in a cycle', () => {
  const values = SAMPLES.map((t) => brightness(0, t, cfg));
  assert.ok(values.some((b) => b === 1));
  assert.ok(values.some((b) => Math.abs(b - cfg.dim) < 1e-12));
});

test('brightness is constant during holds and a cycle lasts 2·(hold + fade)', () => {
  for (const t of SAMPLES) {
    if (isHolding(t, cfg)) {
      const p = phase(t, cfg);
      assert.ok(p === 0 || p === 1, `t=${t}`);
    }
    assert.equal(phase(t, cfg), phase(t + cycleLength(cfg), cfg));
  }
  assert.equal(cycleLength(cfg), 2 * (cfg.hold + cfg.fade));
});

test('nextChangeAt points at the start of the next fade', () => {
  for (const t of SAMPLES) {
    const next = nextChangeAt(t, cfg);
    if (isHolding(t, cfg)) {
      assert.ok(next > t);
      assert.equal(phase(next - 1, cfg), phase(t, cfg), 'still holding just before');
      assert.ok(!isHolding(next, cfg), 'fading at next');
    } else {
      assert.equal(next, t);
    }
  }
});

test('pause: every bulb reaches full brightness after `fade` and stays there (R4.4)', () => {
  const pausedAt = T0 + cfg.hold + cfg.fade / 3; // in the middle of a fade
  for (const index of [0, 1, 2, 3]) {
    const from = brightness(index, pausedAt, cfg);
    let prev = from;
    for (let t = pausedAt; t <= pausedAt + cfg.fade; t += 10) {
      const b = transition(from, 1, t, pausedAt, cfg);
      assert.ok(b >= prev - 1e-12, 'monotonic toward lit');
      prev = b;
    }
    assert.equal(transition(from, 1, pausedAt + cfg.fade, pausedAt, cfg), 1);
    assert.equal(transition(from, 1, pausedAt + 10 * cfg.fade, pausedAt, cfg), 1);
  }
  assert.ok(!isSettled(pausedAt + cfg.fade - 1, pausedAt, cfg));
  assert.ok(isSettled(pausedAt + cfg.fade, pausedAt, cfg));
});

test('ease is clamped and smooth at both ends', () => {
  assert.equal(ease(-1), 0);
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);
  assert.equal(ease(2), 1);
  assert.ok(Math.abs(ease(0.5) - 0.5) < 1e-12);
});
