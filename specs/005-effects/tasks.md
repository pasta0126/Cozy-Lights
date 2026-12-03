# 005 — Light effects · Tasks

**Status:** Approved (2026-12-03)

### T1 · `effects.js` + tests
- [x] The eight effects, Cycle All and Shuffle as pure functions (design §1–2); `tests/effects.test.js` (design §6).

**Covers:** R1, R1.2, R2.1, R2.2, R2.5

### T2 · Settings, tray, loop
- [x] `Effect` in `settings.rs` + tray submenu; `main.js` uses the active effect, smooth switching, sleeping when possible.

**Covers:** R1.1, R1.3, R2.3, R2.4, R3.1

### T3 · Release 1.2.0
- [x] Headless captures (a sheet of every effect at three moments), then publish `v1.2.0` directly (no RCs); the user checks the published release.

## Checklist

| # | Check | Req. |
|---|-------|------|
| E1 | Each effect looks as described, in Top and All Edges | R1 |
| E2 | Switching effects is smooth; the choice is remembered | R1.1, R1.3 |
| E3 | Cycle All and Shuffle move on every ~30 s with a smooth blend | R1.2 |
| E4 | Same effect at the same moment on every monitor | R2.2 |
| E5 | Speed Slow/Fast affects every effect; Pause lights everything | R2.1, R2.3 |
| E6 | CPU impact not noticeable with Cycle All, All Edges, 3 monitors | R3.1 |
