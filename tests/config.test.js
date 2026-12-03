import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG, SIZES, DEFAULT_SIZE, scaledConfig, bulbHeight } from '../src/config.js';
import { layoutGarland } from '../src/garland.js';

const rust = (file) => readFileSync(new URL(`../src-tauri/src/${file}`, import.meta.url), 'utf8');

test('size factors match settings.rs (design §13)', () => {
  const src = rust('settings.rs');
  for (const [id, factor] of Object.entries(SIZES)) {
    const name = id[0].toUpperCase() + id.slice(1);
    const m = src.match(new RegExp(`Size::${name} => ([0-9.]+),`));
    assert.ok(m, `factor for ${name} in settings.rs`);
    assert.equal(Number(m[1]), factor, id);
  }
  assert.match(src, new RegExp(`DEFAULT: Size = Size::${DEFAULT_SIZE[0].toUpperCase()}${DEFAULT_SIZE.slice(1)};`));
});

test('base strip height matches placement.rs', () => {
  const m = rust('placement.rs').match(/STRIP_HEIGHT_LOGICAL: f64 = ([0-9.]+);/);
  assert.equal(Number(m[1]), CONFIG.stripHeight);
});

test('scaledConfig scales lengths only', () => {
  const c = scaledConfig(CONFIG, 'small');
  assert.equal(c.stripHeight, CONFIG.stripHeight * 0.5);
  assert.equal(c.arcWidth, CONFIG.arcWidth * 0.5);
  assert.equal(c.sag, CONFIG.sag * 0.5);
  assert.equal(c.bulb.glassHeight, CONFIG.bulb.glassHeight * 0.5);
  assert.equal(c.bulbsPerArc, CONFIG.bulbsPerArc);
  assert.equal(c.maxFps, CONFIG.maxFps);
  assert.deepEqual(c.palette, CONFIG.palette);
  assert.deepEqual(c.animation, CONFIG.animation);
  assert.deepEqual(scaledConfig(CONFIG, 'large'), { ...CONFIG, bulb: { ...CONFIG.bulb } });
  assert.equal(CONFIG.arcWidth, 300, 'CONFIG itself is not modified');
});

test('unknown size falls back to the default', () => {
  assert.deepEqual(scaledConfig(CONFIG, 'huge'), scaledConfig(CONFIG, DEFAULT_SIZE));
});

test('arc count per size at 1920 px: Small 13, Medium 9, Large 6 (R10.1)', () => {
  const arcs = (size) => layoutGarland(1920, scaledConfig(CONFIG, size)).arcs.length;
  assert.equal(arcs('small'), 13);
  assert.equal(arcs('medium'), 9);
  assert.equal(arcs('large'), 6);
});

test('every size fits its strip (vertical budget)', () => {
  for (const size of Object.keys(SIZES)) {
    const c = scaledConfig(CONFIG, size);
    const h = bulbHeight(c.bulb);
    for (const W of [1280, 1920, 2560]) {
      for (const b of layoutGarland(W, c).bulbs) {
        const bottom = b.y + h * Math.cos(b.angle) + (c.bulb.glassWidth / 2) * Math.abs(Math.sin(b.angle));
        assert.ok(bottom + c.bulb.glow <= c.stripHeight + 1e-9, `${size} W=${W}`);
      }
    }
  }
});
