# 005 — Light effects · Design

**Status:** In review (2026-12-03)
**Requirements:** [requirements.md](requirements.md) (in review)

## 1. Effects are pure functions of time

Like the 1.0 alternation (001 §5), every effect is a pure function, in a new `effects.js`:

```js
/** brightness ∈ [dim, 1] of bulb `index` (of `count`) at time t (ms). */
effect.brightness(index, count, t, params) → number
/** When the output next changes; Infinity if it never does (Steady). */
effect.nextChangeAt(t, params) → number
```

- **No state:** the same `t` (wall clock, `Date.now()`) gives the same picture on every monitor (R2.2), and tests can sample any moment.
- **Speed (R2.1):** `t` is scaled before calling the effect: `t × speedFactor` (Slow 0.5, Normal 1, Fast 2). *Alternate* keeps its 006 timings at every speed (Slow 4 s / 1.5 s is not exactly ×2; kept so the 1.1 look does not change).
- **Pseudo-randomness without state:** *Twinkle* and *Shuffle* use a hash of `(bulb index, time slot)` / `(cycle segment)`, so "random" is the same everywhere and repeatable in tests.

| Effect | Formula (sketch) |
|--------|------------------|
| Alternate | the 001 cross-fade (`animation.js`, unchanged) |
| Twinkle | time slots of ~0.7 s; in each slot a bulb is dim if `hash(i, slot)` is in the lowest 35 %; brightness eases between slots → at least half lit |
| Chase | step `s = floor(t / step)`; bulb is dim if `(i − s) mod 4 == 3`; each step eases over ~40 % of the step |
| Waves | `dim + (1−dim)·(0.5 + 0.5·sin(2π·(i/λ − t/T)))`, λ ≈ 8 bulbs, T ≈ 3 s |
| Breathe | `dim + (1−dim)·ease(triangle(t / 4 s))` for every bulb |
| Breathe & Flash | 2 breaths (8 s) + 3 flashes (≈ 1.5 s: 0.25 s on, 0.25 s dim, eased edges of 60 ms) |
| Fill | bulb `i` turns on at `i·Δ`, all hold, then off in the same order; `Δ = 2.5 s / count` so the fill takes ~2.5 s on any garland |
| Steady | 1 |

## 2. Cycle All / Shuffle (R1.2)

- Segments of `segment = 30 s` (scaled by speed). Segment `k = floor(t / segment)`.
- *Cycle All*: effect `k mod N` of the list (without Steady). *Shuffle*: the next effect is drawn from `hash(k)`, skipping the previous one.
- The last `blend = 1.5 s` of a segment mixes the two effects: `b = lerp(current, next, ease(x))`.

## 3. Switching effects (R1.1)

The same transition as pause and speed (001 §5, 006 §2): snapshot every bulb's brightness, ease to the new effect over 1 s.

## 4. Drawing loop

- `main.js` asks the active effect for `nextChangeAt(t)`: Alternate and Steady can sleep (as now); the others request frames continuously at ≤ 30 fps.
- Optional saving if the CPU check (R3.1) needs it: *Breathe* and *Waves* at 20 fps, chosen per effect (`maxFps` in the effect's params).

## 5. Settings, tray

- `settings.rs`: `Effect` choice (`alternate` default, `twinkle`, `chase`, `waves`, `breathe`, `breathe-flash`, `fill`, `steady`, `cycle`, `shuffle`); part of `garland:appearance`.
- Tray: **Effect** submenu right after *Pause Animation*, with a separator before *Cycle All* / *Shuffle*.

## 6. Tests (`tests/effects.test.js`)

For every effect, sampled over several minutes for 50 and 400 bulbs: brightness within `[dim, 1]`; continuous (bounded change between close samples, with the flash edges' slope as the limit); Twinkle ≥ 50 % lit at every sample; Chase pattern 3:1 and moving; Cycle/Shuffle blends continuous and never the same effect twice in a row (Shuffle); same output for the same `t` (determinism); Alternate identical to 1.1.
