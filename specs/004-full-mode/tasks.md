# 004 — Full mode · Tasks

**Status:** Approved (2026-12-03)

### T1 · Geometry + tests
- [x] `layoutEdge`, `layoutFrame` (design §2); `layoutGarland` unchanged for Top mode.
- [x] `tests/frame.test.js`: arcs equal per edge; cable continuous and closed through the 4 corners; every bulb inside the window and pointing to the center; no two bulbs closer than a bulb width (all sizes, 3–6 bulbs per arc, 800×600 … 3840×2160, portrait too); no adjacent equal colors including the wrap; Top mode output identical to 1.0.

**Covers:** R2.1–R2.6

### T2 · Window, settings, tray
- [x] `Mode` in `settings.rs` (+ tests); `placement::compute` by mode; **Edges** submenu; `garland:appearance` event and `__COZY__` fields.

**Covers:** R1.1–R1.3, R2.1

### T3 · Drawing
- [x] `main.js`: frame layout and cable from path commands; dirty bands in Full mode.

**Covers:** R2.1–R2.4, R3.2

## Checklist

| # | Check | Req. |
|---|-------|------|
| F1 | *All Edges*: a frame on every monitor, inside menu bar / Dock / taskbar; bulbs point inward; corners clean | R2.1–R2.4 |
| F2 | Switching *Top Only* ↔ *All Edges* applies at once on every monitor and is remembered | R1.2, R1.3 |
| F3 | Clicks, scrolling and typing work everywhere on screen; desktop-only mode still covered by windows | R3.1 |
| F4 | CPU impact still not noticeable with *All Edges* on 3 monitors | R3.2 |
| F5 | macOS: Mission Control, screenshots and Spaces behave normally | Risk 2 |
