// Ornament layout and artwork manifest (003 design §7).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  CONFIG, SIZES, BULBS_PER_ARC, ORNAMENT_SETS, BULB_STYLES, ART_STYLES, TINTED_ORNAMENTS,
  appearanceConfig, bulbHeight,
} from '../src/config.js';
import { layoutGarland, layoutFrame, frameDepth } from '../src/garland.js';
import {
  ornamentHooks, ornamentSequence, pickSpecials, layoutOrnaments, bulbBoxes, hits,
} from '../src/ornaments.js';
import { BULB_ART, ORNAMENT_ART } from '../src/art/manifest.js';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const W = 1920;
const H = 1080;

function scene(appearance) {
  const config = appearanceConfig(CONFIG, appearance);
  const layout = config.mode === 'full' ? layoutFrame(W, H, config) : layoutGarland(W, config);
  const hooks = ornamentHooks(layout, config.mode);
  const specials = pickSpecials(appearance.ornamentSeed ?? 1, config.ornaments.specials, hooks.length, ORNAMENT_ART);
  const ornaments = layoutOrnaments(hooks, layout.bulbs, config, ORNAMENT_ART, BULB_ART, specials);
  return { config, layout, hooks, ornaments };
}

const all = [];
for (const size of Object.keys(SIZES))
  for (const bulbsPerArc of BULBS_PER_ARC)
    for (const mode of ['top', 'full'])
      for (const bulbStyle of ['classic', 'star', 'mix'])
        all.push({ size, bulbsPerArc, mode, bulbStyle, ornaments: 'all', ornamentSeed: 7 });

test('every file in the manifest exists, and every style and type has art', () => {
  const files = [];
  const collect = (v) => {
    if (typeof v === 'string' && v.endsWith('.png')) files.push(v);
    else if (v && typeof v === 'object') Object.values(v).forEach(collect);
  };
  collect(BULB_ART);
  collect(ORNAMENT_ART);
  for (const f of files) assert.ok(existsSync(SRC + f), f);
  for (const id of ART_STYLES) assert.ok(BULB_ART.styles[id], id);
  for (const set of Object.values(ORNAMENT_SETS))
    for (const t of [...set.types, ...set.specials]) assert.ok(ORNAMENT_ART[t]?.length, t);
  for (const t of TINTED_ORNAMENTS) assert.ok(ORNAMENT_ART[t].every((v) => v.tint), t);
});

test('ornaments never overlap a bulb and fit the band (R2.7)', () => {
  for (const a of all) {
    const { config, layout, ornaments } = scene(a);
    const boxes = bulbBoxes(layout.bulbs, config, BULB_ART);
    for (const o of ornaments) {
      const label = JSON.stringify(a);
      assert.ok(o.y + o.drop + o.h <= frameDepth(config) + 1e-6, `fits: ${label}`);
      assert.ok(o.h >= bulbHeight(config.bulb) - 1e-6, `not smaller than a bulb: ${label}`);
      for (const b of boxes) assert.ok(!hits(b.corners, o.left, o.y + o.drop, o.w, o.h), `overlap: ${label}`);
    }
  }
});

test('every ornament hangs on a thread, all at the same length (R2.2, 1.3.1)', () => {
  for (const a of all) {
    for (const ornaments of ['all', 'classic', 'catalan']) {
      const { config, ornaments: list } = scene({ ...a, ornaments });
      const min = config.ornament.minDrop * bulbHeight(config.bulb);
      for (const o of list) {
        assert.ok(o.drop >= min - 1e-9, `thread: ${JSON.stringify(a)}`);
        assert.equal(o.drop, list[0].drop, `same length: ${JSON.stringify(a)}`);
      }
    }
  }
});

test('only top-edge hooks, without the Top-mode end hooks (R2.3)', () => {
  const top = scene({ mode: 'top', ornaments: 'classic' });
  assert.equal(top.ornaments.length, top.layout.anchors.length - 2);
  for (const o of top.ornaments) assert.ok(o.x > 0 && o.x < W);
  const full = scene({ mode: 'full', ornaments: 'classic' });
  for (const o of full.ornaments) assert.equal(o.y, full.config.anchorY);
});

test('no ornament matches its neighbor (R2.4)', () => {
  for (const id of Object.keys(ORNAMENT_SETS)) {
    const { ornaments } = scene({ ornaments: id, ornamentSeed: 3 });
    for (let i = 1; i < ornaments.length; i++) {
      const [p, q] = [ornaments[i - 1], ornaments[i]];
      assert.ok(p.type !== q.type || p.variant !== q.variant, `${id} at ${i}`);
    }
  }
  const seq = ornamentSequence(ORNAMENT_SETS.classic.types, ORNAMENT_ART);
  assert.notEqual(seq.at(-1).type, seq[0].type); // also where the sequence wraps
});

test('exactly one Tió and one caganer, on different hooks (R2.9)', () => {
  for (const ornaments of ['catalan', 'all']) {
    for (let seed = 0; seed < 50; seed++) {
      const s = scene({ ornaments, ornamentSeed: seed });
      const count = (t) => s.ornaments.filter((o) => o.type === t).length;
      assert.equal(count('tio'), 1);
      assert.equal(count('caganer'), 1);
      if (ornaments === 'catalan') assert.equal(s.ornaments.length, 2);
      else assert.equal(s.ornaments.length, s.hooks.length);
    }
  }
});

test('specials stay put across relayout with the same seed, move with a new one', () => {
  const art = ORNAMENT_ART;
  const a = pickSpecials(42, ['tio', 'caganer'], 10, art);
  assert.equal(pickSpecials(42, ['tio', 'caganer'], 12, art, a), a); // hooks still exist
  assert.notEqual(pickSpecials(42, ['tio', 'caganer'], 3, art, a).picks, undefined);
  const hooks = new Set();
  for (let seed = 0; seed < 30; seed++) hooks.add(pickSpecials(seed, ['tio', 'caganer'], 10, art).picks[0].hook);
  assert.ok(hooks.size > 3, 'different seeds give different places');
  assert.equal(pickSpecials(1, ['tio', 'caganer'], 1, art).picks.length, 1);
  assert.equal(pickSpecials(1, ['tio', 'caganer'], 0, art).picks.length, 0);
});

test('Mix: adjacent bulbs never share a style', () => {
  const config = appearanceConfig(CONFIG, { bulbStyle: 'mix' });
  const { bulbs } = layoutGarland(W, config);
  for (let i = 1; i < bulbs.length; i++) assert.notEqual(bulbs[i].styleIndex, bulbs[i - 1].styleIndex);
  assert.equal(BULB_STYLES.mix.length, ART_STYLES.length);
});
