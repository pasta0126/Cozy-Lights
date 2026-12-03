# 006 — Preferences · Tasks

**Status:** Approved (2026-12-03)

### T1 · Settings + tray
- [x] `settings.rs`: `theme`, `bulbsPerArc`, `speed`, `glow` with lenient parsing + tests; tray submenus via `choice_submenu`.

**Covers:** R1.1, R2.1, R3.1, R4.1, R5.1

### T2 · Frontend
- [x] `config.js`: `THEMES`, `SPEEDS`, `GLOWS`, `appearanceConfig`; `bulbs.js` glow factor; `main.js` applies each change (speed with a transition).
- [x] Tests: ids match Rust; defaults equal the 1.0 config; every size × bulbs-per-arc × mode fits without overlap; adjacency for multi-color themes; speed change is continuous.

**Covers:** R1.2, R2.2, R3.2, R4.1, R5.2

### T3 · Release 1.1.0 (with 004)
- [x] Headless screenshots of themes / bulbs / Full mode; `v1.1.0` published directly (the user tests on published releases; no more RCs).
- [x] CHANGELOG, README, install notes (menu).

## Checklist

| # | Check | Req. |
|---|-------|------|
| S1 | Each color theme looks right on light and dark wallpapers | R1 |
| S2 | 3, 4, 5, 6 bulbs per arc at every size, Top and All Edges | R2 |
| S3 | Speed change is smooth and all monitors stay in sync | R3 |
| S4 | Glow Soft / Strong look as expected | R4 |
| S5 | All choices kept after Quit + relaunch | R5.1 |
