# 003 — Bulb styles and ornaments · Tasks

**Status:** Approved (2026-12-03)

### T1 · Artwork pipeline
- [x] `tools/prepare-artwork.py` (design §1): split sheets, crop, scale, shared C9 socket, tint/fixed layers, hanging points, `src/art/manifest.js`; a debug preview sheet in the scratch output for review.
- [x] Run it, commit `src/art/`; check the total size (design risk 4). Document how to run it in `assets/bulbs/README.md`.

**Covers:** R3.1, R3.2, R3.3

### T2 · Settings, ids, tray
- [x] `BulbStyle` and `Ornaments` in `settings.rs` (defaults `classic`, `none`), sent in `garland:appearance` / `__COZY__`; two submenus after *Colors*.
- [x] `BULB_STYLES`, `ORNAMENT_SETS` and defaults in `config.js`; `normalizeAppearance` / `appearanceConfig`; ids test extended.

**Covers:** R1.1, R1.5, R2.1, R2.8, R4.1

### T3 · Image bulb renderer
- [x] `ImageBulbRenderer` (design §3): sizes, tinted off/on sprites with halo and core light, `styleIndex`; `styleIndex` assigned in `layoutGarland` / `layoutFrame` for Mix.
- [x] `main.js` uses it; fallback to `ProceduralBulbRenderer` and no ornaments if an image fails.
- [x] Tune `coreLight` / `offLift` against the 1.2 look with headless captures (kept 0.4 / 0.15).

**Covers:** R1.2, R1.3, R1.4, R4.3

### T4 · Ornament layout + tests
- [x] `layoutOrnaments` (design §4): top-edge hooks, size, drop, scale-to-fit, sequence, colors; top-edge anchors from `layoutFrame`.
- [x] Tió and caganer: `ornamentSeed` from Rust (T2), seeded picks, kept across relayout.
- [x] `tests/ornaments.test.js` and manifest test (design §7).

**Covers:** R2.2, R2.3, R2.4, R2.6, R2.7, R2.9

### T5 · Drawing ornaments
- [x] Ornament sprites (tinted where needed) drawn with their threads into the cable layer; relayout on `ornaments` or `ornamentSeed` change.

**Covers:** R2.5, R4.2

### T6 · Release 1.3.0
- [x] Headless captures: every bulb style in every theme; every ornament set at 3 and 6 bulbs per arc, Top and All Edges, three sizes.
- [x] Update specs index, README (features), CHANGELOG; publish `v1.3.0` directly (no RCs); the user checks the published release.

### T7 · 1.3.1 — corrections after the user's review
- [x] Spec amended (R1.1, R2.2, design §2 and §4).
- [x] Bulb styles: Strawberry and the puffy Star removed, the faceted star becomes `star` (script, manifest, `settings.rs`, `config.js`, tests).
- [x] Ornaments always on a thread, one drop per garland (`minDrop`); tests.
- [x] Captures; CHANGELOG, README; publish `v1.3.1`.

**Covers:** R1.1, R2.2

### T8 · 1.3.2 — ornaments suspended
- [x] Spec: R2 marked as suspended.
- [x] `ORNAMENTS_ENABLED = false` in Rust: no **Ornaments** submenu, `ornaments` always sent as `none` (the saved choice is kept).
- [x] CHANGELOG, README. Published together with 010 as `v1.4.0` (user's decision).

**Covers:** R2 (suspension)

## Checklist

| # | Check | Req. |
|---|-------|------|
| B1 | Every bulb style looks right in every color theme, lit and dim | R1.1, R1.2 |
| B2 | Classic still feels like 1.2 (slightly different, not worse) | R1.2 |
| B3 | Effects, Glow and Bulbs per Arc work with every style, Mix included | R1.3, R1.4 |
| O1 | Each ornament set shows the right ornaments, top edge only, no overlaps | R2.1–R2.4, R2.7 |
| O2 | Baubles, bells and snowflakes follow the color theme | R2.6 |
| O3 | One Tió and one caganer per monitor; they move after restarting or reselecting Catalan | R2.9 |
| O4 | Choices remembered after restart | R1.5, R2.8 |
| P1 | CPU impact still not noticeable (All Edges, Mix, All ornaments, 3 monitors) | R4.2 |
