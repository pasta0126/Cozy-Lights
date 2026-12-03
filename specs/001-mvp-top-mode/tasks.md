# 001 — MVP: Top mode · Tasks

**Status:** Done (2026-12-03), released in 1.0.0. Revision 2 approved 2026-12-03; revision 1 approved 2026-12-02.
**Requirements:** [requirements.md](requirements.md) (rev. 2) · **Design:** [design.md](design.md) (rev. 2)

**Revision 2:** new Phase 2b (every monitor, sizes, the mixed-scaling fix); Phase 3 rewritten for the even/odd alternating animation; T4.1 merged into T2.6; checklist items added for monitors and sizes.

## How to use this plan

- Tasks are done **in order**. Each phase ends with a checkpoint reviewed by the user before moving on.
- Each task lists the requirements it covers and its **Done when** criteria.
- Mark tasks `[x]` when done. If a task reveals that the design is wrong, **stop and update `design.md` first**.
- Phase 1 is a **technical spike**: it attacks the highest risks (design §11: risks 2, 3 and 5) before any garland code is written.

---

## Phase 0 — Foundation

### T0.1 · Minimal buildable app
- [x] Add `src-tauri/src/lib.rs` with an empty `run()` that starts Tauri with no windows.
- [x] Add a placeholder `src/index.html` + `src/style.css` (transparent `html`/`body`, no margins, no scrollbars).
- [x] Add `npm test` → `node --test "tests/**/*.test.js"`.

**Covers:** — (enabler) · **Done when:** `npm run dev` compiles and starts without errors on macOS.

### T0.2 · CI workflow (GitHub Actions)
- [x] `.github/workflows/build.yml`, triggered on push to `main`, on pull requests and manually.
- [x] Job `test` (ubuntu): `npm ci && npm test`.
- [x] Job `build-macos` (macos): universal build (`--target universal-apple-darwin`) → uploads the `.dmg` as an artifact.
- [x] Job `build-windows` (windows): NSIS build → uploads the installer **and** the raw `.exe` (portable) as artifacts.
- [x] Rust and npm caches to keep builds fast.

**Covers:** R9.2, R9.3 (build side) · **Done when:** a push produces the three artifacts, downloadable from the Actions run.

---

## Phase 1 — Technical spike (risks first)

### T1.1 · Transparent overlay window
- [x] Create the `lights-top` window from Rust in `setup` with the properties in design §2 (`transparent`, no decorations or shadow, not resizable, `always_on_top`, `skip_taskbar`, `visible_on_all_workspaces`).
- [x] Create it hidden, position it, then show it.
- [x] Temporary test drawing in `index.html`: a line and a few colored circles on a fully transparent background.

**Covers:** R1.4, R2.3, R2.5 · **Done when:** on both platforms, only the test drawing is visible: no black or white background, frame or shadow (**risk 2**).

### T1.2 · Placement on the primary monitor
- [x] `placement.rs`: read the primary monitor's `work_area` and scale factor; compute position and size in physical pixels (width = work area, height = `100 × scale`).
- [x] ~~If `work_area` is not available in the Tauri version used, implement the fallback~~ Not needed: `work_area` and `focusable` exist in Tauri 2.13 (**risk 5 resolved**).

**Covers:** R1.1, R1.2, R1.3 · **Done when:** on macOS the strip sits right below the menu bar across the full width; on Windows it sits at the top of the screen (and below the taskbar if the taskbar is at the top).

### T1.3 · Never get in the way
- [x] `set_ignore_cursor_events(true)`.
- [x] `focused(false)` + `focusable(false)`.
- [x] ~~If Windows still activates the window, apply `WS_EX_NOACTIVATE`~~ Not needed: no focus stealing on Windows (Checkpoint 1).
- [x] macOS: `ActivationPolicy::Accessory`.

**Covers:** R2.1, R2.2, R2.4, R2.6 · **Done when:** checklist items M1–M6 and W1–W5 pass (see *Manual verification*).

### T1.4 · Minimal tray and clean exit
- [x] `tray.rs`: tray icon (template icon on macOS) with a single **Quit Cozy Lights** item.
- [x] `WindowEvent::Destroyed` → `app.exit(0)`.

**Covers:** R5.1, R5.3, R7.2 · **Done when:** *Quit* closes the app completely, and no process is left behind on either platform.

**Spike notes (macOS, 2026-12-02):** transparent window confirmed (no background, frame or shadow); strip placed right below the menu bar at full width; process type is `UIElement` (no Dock icon, not in Cmd+Tab); the frontmost app keeps focus after launch.

### ✅ Checkpoint 1 — Spike go/no-go
**Passed (2026-12-03):** preview 2 and 3 tested on a 3-monitor Windows PC; transparency, click-through and focus OK. `WS_EX_NOACTIVATE` was not needed.
User tests the CI build on the Windows PC and the local build on the Mac. If any risk materializes and the mitigation in design §11 does not work, **update `design.md`** before Phase 2.

---

## Phase 2 — Garland rendering

### T2.1 · Parameters
- [x] `src/config.js` with the `CONFIG` object from design §3 (strip height, arc width, sag, anchor Y, bulbs per arc, cable width, max fps) and the color palette.

**Covers:** R3.5, R3.6 · **Done when:** every geometry/animation value is read from `CONFIG`, with no magic numbers elsewhere.

### T2.2 · Geometry (`garland.js`) + tests
- [x] Pure function `layoutGarland(width, config)` → `{ arcs, anchors, bulbs }` following design §3 (parabola, `round(W/arcWidth)` arcs, bulbs at `t_k = (k+0.5)/m`, angle from slope, cyclic colors).
- [x] `tests/garland.test.js`:
  - arc count and equal widths for `W` = 300, 1280, 1512, 1920, 2560, 3840;
  - anchors at `x = 0` and `x = W`;
  - bulbs symmetric within each arc; middle bulbs nearly horizontal, outer ones tilted with opposite signs;
  - no two adjacent bulbs share a color;
  - everything fits within `stripHeight` (vertical budget).

**Covers:** R3.2, R3.3, R3.4, R3.5, R3.6, R4.3 · **Done when:** `npm test` passes.

### T2.3 · Bulb renderer (`bulbs.js`)
- [x] The `BulbRenderer` contract from design §4, documented with JSDoc.
- [x] `ProceduralBulbRenderer`: pre-renders an *off* and an *on* sprite per color (socket, glass, radial gradient, glow) at the current `devicePixelRatio`.
- [x] `draw(ctx, colorIndex, brightness)` = off sprite + on sprite with `globalAlpha = brightness`.

**Covers:** R8.1, R1.5 · **Done when:** nothing outside `bulbs.js` knows how a bulb is drawn.

### T2.4 · Static garland on screen
- [x] `main.js`: size the canvas to `innerWidth × devicePixelRatio`; compute the layout; cache the cable in an offscreen canvas; draw all bulbs lit.
- [x] Recompute the layout and cable cache on `resize`.
- [x] Remove the spike's test drawing.

**Covers:** R1.1, R1.5, R3.2–R3.4 · **Done when:** the garland matches the sketch and looks crisp on Retina and on Windows at 100%/150% scaling.

**Phase 2 notes (2026-12-03):** the cable is drawn as one quadratic Bézier per arc (exactly the design §3 parabola: control point at the middle, `2·sag` below the anchors). Bulb dimensions and colors also live in `CONFIG`. Verified in a headless Chrome screenshot at 2× (1512 px wide, dark and light backgrounds); still pending: real check in the app on Retina and on Windows at 100%/150%.

**Preview 2 feedback (Windows, 3 monitors, 2026-12-03):** the garland works but appears only on the primary monitor and spills onto the next one (mixed scaling, design risk 7); it is too big for the user's taste; no animation yet (expected: Phase 3). Led to revision 2 of the spec.

---

## Phase 2b — Every monitor and sizes (revision 2)

### T2.5 · Mixed-scaling placement fix
- [x] `placement.rs`: compute the placement **for a given monitor** (not only the primary one).
- [x] `apply`: `set_position` first, then `set_size`; read back `outer_size()` and set the size again if it differs (design §2, risk 7).

**Covers:** R1.6 · **Done when:** on the Windows PC with mixed scaling, every garland ends exactly at its monitor's right edge.

### T2.6 · One garland per monitor + monitor watcher
- [x] `garlands.rs`: registry `monitor identity → window label`; create one `lights-top-<n>` window per monitor at startup (window properties unchanged from T1.1–T1.3).
- [x] Watcher thread, every 1 s: create windows for new monitors, close windows of removed monitors, re-place windows whose work area or scale changed; recreate windows closed by anyone else (design §2).
- [x] Remove the `WindowEvent::Destroyed → exit` handler: the app now exits only via *Quit* (R7.2 rev. 2).
- [x] Empty or failing monitor list → leave the current windows alone.

**Covers:** R1.1–R1.3, R7.1, R7.2 · **Done when:** checklist items M11–M12 and W11–W13 pass.

### T2.7 · Garland sizes + settings file
- [x] `config.js`: `SIZES` and `scaledConfig(config, size)`; `main.js` reads `window.__COZY__.size` and listens to `garland:size` (re-prepares the renderer, recomputes the layout).
- [x] `settings.rs`: `Size` enum with `factor()`, load/save `settings.json` in `app_config_dir()`; default Medium; invalid file → default, no error.
- [x] Windows get their height from the size; new windows receive the initial state through an initialization script (`window.__COZY__`).
- [x] `tray.rs`: **Size** submenu (Small / Medium / Large check items); on pick: save, update checks, resize all windows, emit `garland:size`.
- [x] Tests: `tests/config.test.js` — scaled lengths, unscaled `bulbsPerArc`/`maxFps`/palette, vertical budget and arc counts per size (13/9/6 at 1920 px), and the factors and base strip height in `settings.rs`/`placement.rs` match `config.js`.

**Covers:** R5.2, R9.5, R10.1–R10.4 · **Done when:** `npm test` passes, and changing the size from the tray applies to every monitor at once and survives a restart (checklist M13, W14).

**Phase 2b/3 notes (2026-12-03):** implemented together and checked in headless Chrome at 2× (three sizes, alternation visible). `main.js` waits for a non-zero window size before drawing (found in the headless check: a 0-px canvas made `drawImage` throw). Pending: real check on the 3-monitor Windows PC and on the Mac (checklist M11–M13, W11–W14).

### ✅ Checkpoint 2 — Look and density
**Passed (2026-12-03), preview 3:** a garland on every monitor, each within its edges; sizes OK (default Medium kept); 4 bulbs per arc kept; alternation smooth; pause OK; size remembered.
User reviews the garland on every monitor and both platforms, in the three sizes, and decides the **bulbs per arc** (R3.5) and, if needed, the size factors. Values are updated in `CONFIG` and in the spec. A new GitHub pre-release is published for this review.

---

## Phase 3 — Animation

### T3.1 · Alternating animation logic (`animation.js`) + tests
- [x] `CONFIG.animation = { hold, fade, dim }` (design §5).
- [x] Pure functions: `phase(t, cfg)`, `brightness(index, t, cfg)`, and the pause blend (`pausedBrightness(index, t, pausedAt, cfg)`, `isSettled(...)`), plus `nextChangeAt(t, cfg)` (when the next fade starts, for the idle wait).
- [x] `tests/animation.test.js`:
  - even and odd brightness always add up to `1 + dim` (complementary, R4.2), sampled over several cycles;
  - brightness always within [dim, 1], and continuous (no jump larger than the slope allows between close samples);
  - constant during holds; one full cycle lasts `2·(hold + fade)`;
  - pause: brightness reaches 1 for every bulb after `fade` and stays there; settled reported.

**Covers:** R4.1, R4.2, R4.4, R4.5 · **Done when:** `npm test` passes.

### T3.2 · Animation loop
- [x] `requestAnimationFrame` loop capped at `CONFIG.maxFps` (frames arriving early are skipped), driven by `Date.now()` so every monitor is in sync.
- [x] Draws only while fading; during holds it sleeps (`setTimeout`) until `nextChangeAt`.
- [x] Each frame: `clearRect` → cached cable → bulbs with their brightness.

**Covers:** R4.1, R4.5, R6.1 · **Done when:** the garland alternates smoothly, the measured frame rate is ≤ 30 fps, and nothing is drawn during holds.

### T3.3 · Pause / resume
- [x] Tray: add **Pause Animation** / **Resume Animation** (label toggles) above *Quit*, with a separator.
- [x] Rust emits `animation:paused { paused }` to the window; `main.js` listens via `window.__TAURI__.event.listen`.
- [x] When paused: bulbs ease to fully lit, then the loop **stops**; resuming restarts it. New windows (a monitor plugged in while paused) start paused (`window.__COZY__.paused`).

**Covers:** R4.4, R5.2, R6.2 · **Done when:** after pausing, no frames are drawn (verified with a frame counter in dev builds) until resume or resize.

---

## Phase 4 — Robustness

### T4.1 · ~~Monitor watcher~~ → merged into T2.6 (revision 2)
- [x] Verify: changing the resolution, the scaling, or the macOS Dock/menu bar visibility (or the Windows taskbar position) re-lays out the affected garland within 2 s. *(Passed 2026-12-03 on 1.0.0.)*

**Covers:** R7.1

### T4.2 · Scale changes in the WebView
- [x] Detect `devicePixelRatio` changes → `renderer.prepare()` again, resize the canvas, rebuild the cable cache.

**Covers:** R1.5, R7.1 · **Done when:** moving between 100% and 200% scaling keeps the garland crisp without restarting.

---

## Phase 5 — Packaging and verification

### T5.1 · Admin-free bundles
- [x] `tauri.conf.json`: bundle targets `dmg` (macOS) and `nsis` (Windows); **no `msi`**.
- [x] macOS: ad-hoc signing (`signingIdentity: "-"`), universal binary.
- [x] Windows: `nsis.installMode: "currentUser"`; WebView2 via the download bootstrapper.
- [x] Final tray icons: monochrome template for the macOS menu bar, color icon for Windows.

**Covers:** R9.1, R9.2, R9.3, R9.5 · **Done when:** the CI artifacts install and run as a standard (non-admin) user on both platforms (checklist M9, W8–W9).

### T5.2 · Full manual verification and performance
- [x] Run the full checklist below on macOS and Windows.
- [x] Measure average CPU over 2 minutes with the animation running (Activity Monitor / Task Manager); record the results in this file.
- [x] If CPU ≥ 3%, apply the mitigations in design §11 (risk 4) and measure again.

**Covers:** R6.3 and the whole spec · **Done when:** every checklist item passes and the measurements are recorded.

### T5.3 · ~~Release v0.1.0~~ → superseded by spec 002 (release 1.0.0)
- [x] ~~Bump the version to `0.1.0`, tag `v0.1.0`, and publish a GitHub **pre-release**~~ → done as 1.0.0 by spec 002 (T3.4).
- [x] ~~Release notes include the Gatekeeper/SmartScreen first-launch instructions~~ → `docs/install-notes.md`, included in every release (002 R4).

**Covers:** R9 · **Done when:** the release is downloadable from GitHub.

### ✅ Checkpoint 3 — MVP accepted
**Passed (2026-12-03)** with release candidate 1 of 1.0.0 (spec 002): checklist re-run on Windows (3 monitors) and macOS; performance: no noticeable CPU or performance impact, running or paused (user's observation; no exact figures taken).
User accepts the MVP; spec 001 is closed and specs for feature 002 begin.

---

## Manual verification checklist

### macOS
| # | Check | Req. |
|---|-------|------|
| M1 | Clicking, scrolling and hovering over the garland act on the window/desktop underneath | R2.1 |
| M2 | Typing in another app is never interrupted at launch or while running | R2.2 |
| M3 | The garland stays above regular windows | R2.3 |
| M4 | No Dock icon; Cmd+Tab does not list the app | R2.4 |
| M5 | The garland is visible on every Desktop (Space) | R2.5 |
| M6 | It does not appear over a full-screen app | R2.6 |
| M7 | The strip sits right below the menu bar, full width, with no background | R1.2, R1.4 |
| M8 | Crisp on Retina | R1.5 |
| M9 | The `.dmg` app runs from `~/Applications` and from Downloads without an admin password; no permission prompts | R9.1, R9.2, R9.4 |
| M10 | *Quit* leaves no process running | R5.3, R7.2 |
| M11 | With an external display: a garland on each display, each within its own display | R1.1, R1.6 |
| M12 | Plugging/unplugging a display adds/removes its garland within 2 s | R7.1 |
| M13 | Size Small/Medium/Large applies to every display at once and is kept after Quit + relaunch | R10 |

### Windows
| # | Check | Req. |
|---|-------|------|
| W1 | Clicking, scrolling and hovering over the garland act on the window/desktop underneath | R2.1 |
| W2 | Typing in another app is never interrupted at launch or while running | R2.2 |
| W3 | The garland stays above regular windows | R2.3 |
| W4 | No taskbar button; Alt+Tab does not list the app | R2.4 |
| W5 | It does not appear over a full-screen app | R2.6 |
| W6 | The strip sits at the top of the screen, full width, with no background (also with the taskbar docked at the top) | R1.3, R1.4 |
| W7 | Crisp at 100%, 150% and 200% scaling | R1.5 |
| W8 | The installer runs without a UAC prompt and installs into `%LOCALAPPDATA%` | R9.1, R9.3 |
| W9 | The portable `.exe` runs without installing anything | R9.3 |
| W10 | *Quit* leaves no process running (Task Manager) | R5.3, R7.2 |
| W11 | Three monitors with mixed scaling: a garland on each, none spilling onto a neighbor | R1.1, R1.6 |
| W12 | Plugging/unplugging a monitor or changing its scaling adds/removes/re-lays out its garland within 2 s | R7.1 |
| W13 | Taskbar on a secondary monitor: that garland sits below it if docked at the top | R1.3 |
| W14 | Size Small/Medium/Large applies to every monitor at once and is kept after Quit + relaunch (also with the portable `.exe`) | R10 |

### Performance (record results here)
| Platform | Machine | Monitors | Avg. CPU (running) | Avg. CPU (paused) | Date |
|----------|---------|----------|--------------------|-------------------|------|
| macOS    | user's Mac | 1 | not noticeable | not noticeable | 2026-12-03 |
| Windows  | user's PC | 3 | not noticeable | not noticeable | 2026-12-03 |

---

## Traceability

| Requirement | Tasks |
|-------------|-------|
| R1.1 | T1.2, T2.4, T2.6 |
| R1.2, R1.3 | T1.2, T2.6 |
| R1.4 | T1.1 |
| R1.5 | T2.3, T2.4, T4.2 |
| R1.6 | T2.5 |
| R2.1, R2.2, R2.4, R2.6 | T1.3 |
| R2.3, R2.5 | T1.1 |
| R3.2–R3.4 | T2.2, T2.4 |
| R3.5, R3.6 | T2.1, T2.2, T2.7, Checkpoint 2 |
| R4.1 | T3.1, T3.2 |
| R4.2 | T3.1 |
| R4.5 | T3.1, T3.2 |
| R4.3 | T2.2 |
| R4.4 | T3.1, T3.3 |
| R5.1, R5.3 | T1.4 |
| R5.2 | T2.7, T3.3 |
| R6.1 | T3.2 |
| R6.2 | T3.3 |
| R6.3 | T5.2 |
| R7.1 | T2.6, T4.1, T4.2 |
| R7.2 | T1.4, T2.6 |
| R8.1 | T2.3 |
| R9.1–R9.3, R9.5 | T0.2, T5.1, T5.3 |
| R9.4 | T5.2 (checklist M9) |
| R9.5 | T2.7 |
| R10.1–R10.4 | T2.7 |
