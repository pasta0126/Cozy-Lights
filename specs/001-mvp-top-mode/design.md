# 001 — MVP: Top mode · Design

**Status:** Approved (2026-12-02)
**Requirements:** [requirements.md](requirements.md) (approved)

## 1. Overview

```
┌─────────────────────────── Tauri process (Rust) ───────────────────────────┐
│  lib.rs                                                                    │
│   ├─ setup: app policy (no Dock icon), creates the "lights-top" window     │
│   ├─ placement: computes position and size from the primary monitor        │
│   ├─ monitor watcher: checks for changes every 1 s → repositions           │
│   └─ tray: Pause/Resume Animation · Quit                                   │
│                      │ event "animation:paused" {paused: bool}             │
│                      ▼                                                     │
│  ┌──────────────── WebView (transparent window) ───────────────┐           │
│  │ main.js      ≤30 fps loop, events, canvas sizing            │           │
│  │ garland.js   geometry: anchors, arcs, bulbs                 │  pure     │
│  │ twinkle.js   per-bulb twinkle state                         │  pure     │
│  │ bulbs.js     BulbRenderer (draws one bulb)                  │           │
│  │ config.js    adjustable parameters                          │           │
│  └─────────────────────────────────────────────────────────────┘           │
└────────────────────────────────────────────────────────────────────────────┘
```

**Division of work:** Rust only handles the system side (window, monitor, tray). Everything visual lives in the WebView. `garland.js` and `twinkle.js` are pure functions with no DOM access, so they can be tested with `node --test`.

## 2. Garland window

A single window labeled `lights-top`, created from Rust in `setup` rather than in `tauri.conf.json`, because its size depends on the monitor.

| Property | Value | Requirement |
|----------|-------|-------------|
| `transparent` | `true` (on macOS requires `macOSPrivateApi`) | R1.4 |
| `decorations` / `shadow` / `resizable` | `false` | R1.4 |
| `always_on_top` | `true` (the *floating* level on macOS) | R2.3 |
| `skip_taskbar` | `true` | R2.4 (Windows) |
| `ActivationPolicy::Accessory` | macOS only: no Dock icon and no app menu | R2.4 (macOS) |
| `visible_on_all_workspaces` | `true` | R2.5 |
| `focused(false)` + `focusable(false)` | not activated when shown or clicked | R2.2 |
| `set_ignore_cursor_events(true)` | clicks pass through (Win: `WS_EX_TRANSPARENT`; mac: `ignoresMouseEvents`) | R2.1 |
| Full screen | `fullScreenAuxiliary` is not requested, so it does not appear over full-screen apps | R2.6 |

**Placement (R1.1–R1.3):**
- The primary monitor's **work area** (`work_area`) is used, not its full size.
  - On macOS the work area already excludes the menu bar, so the garland sits right below it.
  - On Windows it excludes the taskbar, so if the taskbar is at the top the garland sits below it.
- `x = work_area.x`, `y = work_area.y`, `width = work_area.width`, `height = 100 logical px × scale factor`. Everything is computed in physical pixels to avoid rounding errors with mixed scaling.

**Monitor changes (R7.1):** a Rust thread polls the primary monitor every 1 s (position, size, work area and scale). If anything changes, it repositions and resizes the window. The WebView receives the DOM `resize` event and recomputes the geometry. The cost of this polling is negligible.

**Shutdown (R7.2):** if the window is destroyed (`WindowEvent::Destroyed`), the app calls `app.exit(0)`.

## 3. Garland geometry (`garland.js`)

Input: width `W` in logical pixels and the parameters in `config.js`.

```js
export const CONFIG = {
  stripHeight: 100,   // window height (logical px)             R3.6
  arcWidth: 300,      // target width of each arc               R3.6
  sag: 45,            // cable sag at the middle of the arc     R3.6
  anchorY: 3,         // anchor height
  bulbsPerArc: 4,     //                                        R3.5
  cableWidth: 2,
  maxFps: 30,         //                                        R6.1
};
```

1. **Arcs (R3.3, R3.6):** `n = max(1, round(W / arcWidth))` and the actual width is `a = W / n`. Anchors sit at `x = i·a` for `i = 0…n`, so there is one at each end and all arcs are the same width.
2. **Cable curve (R3.2):** one parabola per arc, `y(t) = anchorY + 4·sag·t·(1−t)` with `t ∈ [0,1]`. At this scale it is indistinguishable from a catenary, and it is cheaper and simpler to compute. Slope: `dy/dx = 4·sag·(1−2t) / a`.
3. **Bulbs (R3.4, R3.5):** within each arc, bulbs are placed at `t_k = (k + 0.5) / bulbsPerArc`, for `k = 0…bulbsPerArc−1`. This keeps them symmetric and none lands on an anchor. Each bulb stores:
   `{ x, y, angle: atan(slope), colorIndex }`. It is drawn rotated by `angle` so its axis is perpendicular to the cable and it "hangs" from it.
4. **Colors (R4.3):** palette `[red, green, blue, yellow, warm white]`, assigned cyclically along the whole garland. Cyclic order guarantees no two adjacent bulbs share a color, including across arcs.

**Vertical budget:** 3 (anchor) + 45 (sag) + ~28 (bulb) + ~15 (glow) ≈ 91 px, which fits in 100.

## 4. Bulb drawing (`bulbs.js`): interface for R8

```js
/** Contract that the image-based renderer of phase 002 will also fulfil. */
interface BulbRenderer {
  /** Logical bulb size. The anchor point is the top center (the socket). */
  readonly width: number;
  readonly height: number;
  /** Prepares resources (per-color sprites). Called at startup and when the display scale changes. */
  prepare(palette: string[], dpr: number): Promise<void>;
  /** Draws one bulb. ctx is already translated to the socket and rotated.
   *  brightness ∈ [0,1]: 0 = off, 1 = on. */
  draw(ctx, colorIndex: number, brightness: number): void;
}
```

**`ProceduralBulbRenderer` (MVP):**
- `prepare` pre-renders two sprites per color into offscreen canvases:
  - **off:** socket and dark glass;
  - **on:** bright glass with a radial gradient and a glow.
- `draw` paints the *off* sprite and then the *on* sprite on top with `globalAlpha = brightness`.
- **Why:** each frame only does `drawImage`, with no `shadowBlur` or gradients, which are expensive (R6). Also, the two-image model (on/off) is exactly what the phase 002 images will use. Switching renderers will just mean replacing `prepare` (loading PNGs instead of drawing them).

## 5. Animation (`twinkle.js` + `main.js`)

**Per-bulb state:** `{ on: bool, brightness: number, nextToggleAt: ms }`.

- **Twinkle (R4.1):**
  - Each bulb schedules its next toggle randomly: on for 0.8–3 s, off for 0.3–1.2 s.
  - Brightness eases toward its target: `b += (target − b) · min(1, dt / 120 ms)`.
- **Minimum lit (R4.2):** before turning a bulb off, the system checks that at least `ceil(N/2)` remain lit. If not, the toggle is postponed.
- **Pause (R4.4):** all bulbs switch to *on*. Once the transition completes, the loop stops (R6.2).
- **Loop (R6.1):** `requestAnimationFrame` capped at `1000/maxFps` ms between frames. If a frame comes too early, it is skipped.
- **Per-frame drawing:**
  1. `clearRect`.
  2. Cable: a cached layer in an offscreen canvas, regenerated only on resize.
  3. Bulbs: `save → translate → rotate → renderer.draw → restore`.
- **Crispness (R1.5):** `canvas.width = innerWidth · devicePixelRatio` and `ctx.scale(dpr, dpr)`. If `devicePixelRatio` changes, `renderer.prepare` is called again.

## 6. Rust ↔ WebView communication

| Direction | Mechanism | Use |
|-----------|-----------|-----|
| Rust → JS | event `animation:paused` `{ paused: bool }` | Pause/Resume from the tray |
| Rust → JS | the window's native resize (DOM `resize` event) | repositioning after monitor changes |

- `withGlobalTauri: true` is used (`window.__TAURI__.event.listen`), so the frontend needs no bundling.
- Capability: `core:default`, only for `lights-*` windows.
- The WebView makes no calls back to Rust in the MVP.

## 7. Tray (R5)

- `TrayIconBuilder` with a custom icon.
  - On macOS it is a monochrome template (`icon_as_template(true)`) so it adapts to a light or dark menu bar.
  - On Windows it is the full-color icon.
- Menu: **Pause Animation** (label switches to *Resume Animation*), a separator, and **Quit Cozy Lights**. *Quit* calls `app.exit(0)` (R5.3).
- On macOS the menu opens on left click, like any menu bar icon.
- **Important:** with `Accessory` there is no Dock icon or app menu, so the tray is the **only** way to quit. That makes it a critical element.

## 8. Admin-free distribution (R9)

| | macOS | Windows |
|---|---|---|
| Artifact | `.dmg` containing `Cozy Lights.app` (universal binary arm64 + x86_64) | NSIS installer with `installMode: "currentUser"` and a portable `.exe` |
| Destination | Drag to `~/Applications` or any folder | `%LOCALAPPDATA%\Cozy Lights`, no UAC |
| Signing | Ad-hoc (`signingIdentity: "-"`, the minimum Apple Silicon requires) | Unsigned |
| First launch | Gatekeeper warning (right-click → Open) | SmartScreen warning ("Run anyway") |
| Dependencies | None (WKWebView ships with the OS) | WebView2, preinstalled on Windows 11 and up-to-date Windows 10 |
| System permissions | None: no Accessibility, no Screen Recording (R9.4) | None |
| Writes to | Nothing in the MVP (no preferences are saved) | Only the user's install folder |

- No **MSI** is produced, because per-machine installation requires administrator rights.
- WebView2: if it is missing on an old Windows 10, the NSIS installer uses Microsoft's *bootstrapper*, which installs it for the current user when not running as administrator. The portable `.exe` would show an error in that case. This limitation is accepted.

**Building for Windows:** Tauri cannot reliably cross-compile for Windows from macOS. Two options were considered:
- **(A)** Build on the Windows PC, installing Rust and Node there.
- **(B)** A **GitHub Actions** workflow that produces the Mac and Windows artifacts on every push.

**Decision:** (B) GitHub Actions as the main path, in the repo [pasta0126/Cozy-Lights](https://github.com/pasta0126/Cozy-Lights). (A) only for debugging.

## 9. File structure

```
cozy-lights/
├── specs/…
├── src/                       frontend (no bundler)
│   ├── index.html
│   ├── style.css              transparent background, no margins or scrollbars
│   ├── main.js
│   ├── config.js
│   ├── garland.js
│   ├── twinkle.js
│   └── bulbs.js
├── tests/                     node --test (garland, twinkle)
├── src-tauri/
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   ├── capabilities/default.json
│   ├── icons/                 app and tray icons
│   └── src/
│       ├── main.rs
│       ├── lib.rs             setup and startup
│       ├── placement.rs       position/size computation, plus the watcher
│       └── tray.rs            tray menu
└── .github/workflows/build.yml   macOS and Windows builds
```

## 10. Verification

- **Automated** (`node --test`):
  - Geometry: number and width of arcs for several `W`, anchors at both ends, symmetric bulbs, no adjacent repeated colors.
  - Twinkle: always ≥ 50% lit across thousands of simulated steps; pause leaves everything lit.
- **Manual**, with a per-platform checklist in `tasks.md`: click-through, focus, Dock and taskbar, Spaces, scaling, resolution changes, CPU measured with Activity Monitor and Task Manager, and admin-free installation.

## 11. Risks

| # | Risk | Impact | Mitigation |
|---|------|--------|------------|
| 1 | Transparency on macOS uses a private API | Cannot be published on the Mac App Store | Accepted: distribution is via `.dmg` |
| 2 | On Windows, the transparent WebView2 renders a black background on some GPUs or versions | Breaks R1.4 | Test it **first** on the Windows PC (technical spike task) |
| 3 | A non-focusable window that still gets activated when shown on Windows | Breaks R2.2 | `focusable(false)` and show without activating. If that fails, apply the `WS_EX_NOACTIVATE` style via `windows-sys` |
| 4 | CPU/GPU cost of the WebView with an animated transparent window | Breaks R6.3 | Pre-rendered sprites, cached cable, 30 fps. If not enough, drop to 20 fps or redraw only the bulbs that change |
| 5 | The `work_area` or `focusable` API does not exist in the Tauri 2 version used | Blocks placement or focus handling | Verify in the technical spike. Fallbacks: compute the work area with native APIs or set Windows styles directly |
| 6 | Without signing, Gatekeeper and SmartScreen scare other users | Installation friction | Document the steps. Signing is deferred to phase 007 |

## 12. Decisions made

| Question | Decision |
|----------|----------|
| Building for Windows | GitHub Actions (B) |
| Name | Cozy Lights (`com.cozylights.app`) |
| Language | Documentation, code and UI in English |
