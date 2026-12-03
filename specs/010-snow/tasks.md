# 010 — Snowfall · Tasks

**Status:** Approved (2026-12-03)

### T1 · Setting, tray, window
- [x] `snow` in `settings.rs` + appearance; **Snowfall** check item; `placement` with `top_height` and tests.

**Covers:** R1.1, R1.3, R4.1

### T2 · Snow artwork
- [x] `snow-1…4.png` without the ring, `SNOW_ART` in the manifest (design §2).

**Covers:** R2.4

### T3 · `snow.js` + tests
- [x] The particle system (design §3) and `tests/snow.test.js` (design §5).

**Covers:** R2.1–R2.3, R2.5, R2.6

### T4 · Drawing and loop
- [x] Snow under the bulbs, bands, sprites, continuous frames only while active, pause and off fade out (design §4).

**Covers:** R1.2, R3.1, R4.2, R4.3

### T5 · Release 1.4.0 (with 003's 1.3.2 changes)
- [x] Captures (Top and All Edges, three sizes), CHANGELOG (1.3.2 entry folded into 1.4.0), README, version; publish `v1.4.0`.

## Checklist

| # | Check | Req. |
|---|-------|------|
| N1 | Snowfall on/off from the tray, remembered | R1 |
| N2 | Flakes fall from the top lights, varied size, speed, sway and spin, fading out before 30 % of the screen | R2.1–R2.4 |
| N3 | Calm density, at every size and bulbs per arc | R2.5 |
| N4 | Pause: no new flakes, the rest fade, then still | R3.1 |
| N5 | Click-through everywhere, also in the top 30 % (windows and desktop icons) | R4.1 |
| N6 | CPU still low with snow on (three monitors, All Edges) | R4.2 |
