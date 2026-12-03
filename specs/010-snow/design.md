# 010 — Snowfall · Design

**Status:** Approved (2026-12-03 — the user asked to go straight to development)
**Requirements:** [requirements.md](requirements.md) (approved)

## 1. Setting, tray, window

- `settings.rs`: `snow: bool` (key `snow`, default `false`), sent in `garland:appearance` / `__COZY__` like the other appearance fields.
- Tray: a **Snowfall** check item after the submenus (before *Start at Login*); toggling it calls `garlands::set_appearance(|s| s.snow = !s.snow)`.
- `placement::compute(monitor, size, mode, snow)`: in Top mode the height becomes `max(strip, 30 % of the work area)` while snow is on (R4.1). A pure helper `top_height(area_h, scale, size, snow)` is unit-tested. Full mode already covers the work area. `set_appearance` already re-places every window (004 §4).

## 2. Artwork

`tools/prepare-artwork.py` also writes `snow-1…4.png`: the four snowflake ornaments **without their hanging ring**, white, 64 px tall. The ring is removed by using the flake's symmetry: its body is as tall above the center as below, so everything above `2·cy − bottom` is cleared (the center `cy` is found by repeating the centroid on the cropped image). Listed in the manifest as `SNOW_ART`.

## 3. Simulation (`snow.js`)

A small, pure particle system (no DOM), so it can be tested with `node --test` and an injected random function.

```js
const snow = new Snowfall({ random });
snow.setSources(points, { width, maxDepth, bulbHeight });   // on relayout
snow.setSpawning(on);                                     // snow && !paused
snow.step(dtMs);                                          // moves, fades, spawns, drops dead flakes
snow.flakes  // [{ x, y, size, angle, alpha, variant }]
snow.active  // spawning || flakes.length > 0
```

- **Sources (R2.1):** the bulbs of the top edge (Top mode: all bulbs; Full mode: the top edge's), at the bottom of each bulb's glass. A new flake starts at a random source (never the previous one), up to ±0.35 bulb heights to its side, with a quick fade-in (0.4 s).
- **Rate (R2.5):** about `CONFIG.snow.rate` = 2.5 new flakes per second per 1000 logical px of width, at every size and number of bulbs; Poisson-like (each step spawns `rate·dt` on average). At most `CONFIG.snow.max` = 80 flakes per window.
- **Each flake (R2.2):** size `s ∈ [0.2, 0.7] × bulb height`; fall speed `v = lerp(12, 34 px/s, sizeFraction) × (0.8…1.2)`, so small ones are slower; sway `x = x0 + A·sin(φ + ω·t)` with `A ∈ [2, 7] px`, `ω ∈ [0.6, 1.4] rad/s`; rotation speed `±[6°, 30°]/s` from a random start angle.
- **Fade (R2.3):** each flake gets an end depth `e ∈ [0.55, 1] × maxDepth` (`maxDepth` = 30 % of the work-area height). `alpha = fadeIn × (1 − ease((y − y0) / (e − y0)))`; it is removed at `e`. So nothing is ever visible below `maxDepth`.
- **Look (R2.4):** flakes under `0.28 × bulb height` are soft round dots; larger ones use one of the four snowflake images.
- `dt` is clamped to 100 ms, so a hidden window that wakes up does not make the snow jump.

## 4. Drawing and the loop (`main.js`)

- **Order (R4.3):** clear the bands → cable layer → snow → bulbs.
- **Bands:** while snow is active, the top band of every frame grows to `maxDepth`, so falling flakes are cleared and redrawn (Top mode: the whole window already is one band).
- **Sprites:** the four images are pre-scaled once per relayout to a white sprite at 2× the largest flake size; dots are a small radial-gradient sprite. Per flake per frame: `save / translate / rotate / globalAlpha / drawImage / restore`.
- **Schedule (R4.2, R3.1):** `schedule()` asks for frames continuously (capped at 30 fps) while `snow.active`; otherwise it behaves exactly as today. Spawning is `snow && !paused`; after a pause or turning snow off, the remaining flakes fade out and the loop goes back to sleeping.

## 5. Tests

- `snow.js`: with a fixed random — flakes never visible below `maxDepth`; alpha in [0, 1]; spawning off → count reaches 0; rate ≈ expected over a long run; count ≤ max; smaller flakes fall slower on average; dt clamping.
- Rust: `top_height` (snow off = strip; on = 30 % of the area; never smaller than the strip); settings round trip with `snow`.
- Ids/keys: `snow` in `normalizeAppearance` defaults to `false`.

## 6. Risks

1. **CPU with continuous frames.** Mitigation: ≤ 80 flakes, sprites only, 30 fps cap, clearing only the snow band in Full mode; measured in the user check.
2. **Taller window in Top mode** on macOS with *On Desktop Only*: same click-through rules; checked by the user (desktop icons in the top 30 % must stay clickable).
