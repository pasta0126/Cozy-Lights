# 001 — MVP: Top mode · Design

**Status:** Revision 2 — pending approval (2026-12-03). Revision 1 approved 2026-12-02.
**Requirements:** [requirements.md](requirements.md) (revision 2)

**Revision 2:** one window per monitor (§2), placement order fixed for mixed scaling (§2, risk 7), garland sizes and the settings file (§3, §7, §8, new §13), even/odd alternating animation instead of random twinkling (§5). Changed sections: §1, §2, §3, §5, §6, §7, §8, §9, §10, §11.

## 1. Overview

```
┌─────────────────────────── Tauri process (Rust) ───────────────────────────┐
│  lib.rs                                                                    │
│   ├─ setup: app policy (no Dock icon), loads settings, starts the garlands │
│   ├─ garlands: one "lights-top-N" window per monitor, kept in sync by a    │
│   │            monitor watcher (every 1 s): add / remove / reposition      │
│   ├─ placement: position and size of a garland on its monitor             │
│   ├─ settings: garland size, stored in settings.json                       │
│   └─ tray: Pause/Resume Animation · Size ▸ · Quit                          │
│                      │ events "animation:paused", "garland:size"           │
│                      ▼                                                     │
│  ┌──────────────── WebView (transparent window) ───────────────┐           │
│  │ main.js      ≤30 fps loop, events, canvas sizing            │           │
│  │ garland.js   geometry: anchors, arcs, bulbs                 │  pure     │
│  │ animation.js even/odd brightness over time, pause blend     │  pure     │
│  │ bulbs.js     BulbRenderer (draws one bulb)                  │           │
│  │ config.js    adjustable parameters                          │           │
│  └─────────────────────────────────────────────────────────────┘           │
└────────────────────────────────────────────────────────────────────────────┘
```

**Division of work:** Rust only handles the system side (window, monitor, tray). Everything visual lives in the WebView. `garland.js` and `animation.js` are pure functions with no DOM access, so they can be tested with `node --test`.

## 2. Garland windows

One window **per connected monitor** (R1.1), labeled `lights-top-<n>` (`n` is a counter that only grows, so a label is never reused). Windows are created from Rust rather than in `tauri.conf.json`, because their number and size depend on the monitors. Every window has the properties below.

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

**Placement (R1.1–R1.3, R1.6):**
- Each monitor's **work area** (`work_area`) is used, not its full size.
  - On macOS the work area already excludes the menu bar, so the garland sits right below it.
  - On Windows it excludes the taskbar, so if the taskbar is at the top the garland sits below it.
- `x = work_area.x`, `y = work_area.y`, `width = work_area.width`, `height = stripHeight(size) logical px × that monitor's scale factor`. Everything is computed in physical pixels to avoid rounding errors with mixed scaling.
- **Order matters (risk 7):** first `set_position`, **then** `set_size`. On Windows, moving a window onto a monitor with a different scale makes the OS rescale it (`WM_DPICHANGED`). If the size is set first, it gets multiplied by the scale ratio and the garland spills onto the next monitor (seen in preview 2: ~1.25× too wide). After applying, `outer_size()` is read back; if it does not match, the size is set again.
- On macOS, secondary displays have a menu bar only when *Displays have separate Spaces* is on; `work_area` already reflects this.

**Monitor identity:** a monitor is identified by its name plus its physical position (`(name, x, y)`). Two identical monitors can share a name, but not a position. A rearranged monitor is therefore seen as one monitor removed and another added, which is harmless: its window is simply recreated.

**Monitor changes (R7.1):** a Rust thread polls `available_monitors()` every 1 s and compares the result with the open garlands (by monitor identity, plus work area and scale):
- new monitor → create a window;
- monitor gone → close its window;
- work area or scale changed → reposition and resize.

The WebView receives the DOM `resize` event and recomputes the geometry. The cost of this polling is negligible. If `available_monitors()` fails or returns an empty list (e.g. a laptop with the lid closed and no display), the current windows are left as they are.

**Closed windows (R7.2):** the app keeps a registry `monitor → window label`. A window closed by anything other than the watcher is missing on the next poll and is recreated. The app only exits through the tray's *Quit*. The tray icon is always present, so the app is never an invisible process.

## 3. Garland geometry (`garland.js`)

Input: width `W` in logical pixels and the parameters in `config.js`, **scaled for the current size** (§13).

```js
export const CONFIG = {
  stripHeight: 100,   // window height (logical px)             R3.6
  arcWidth: 300,      // target width of each arc               R3.6
  sag: 45,            // cable sag at the middle of the arc     R3.6
  anchorY: 3,         // anchor height
  bulbsPerArc: 4,     //                                        R3.5
  cableWidth: 2,
  maxFps: 30,         //                                        R6.1
  bulb: { … },        // socket and glass dimensions, glow
  palette: [ … ],     //                                        R4.3
};
```

These are the **Large** values. `scaledConfig(CONFIG, size)` returns a copy with every length multiplied by the size factor (§13); `bulbsPerArc`, `maxFps` and the palette are not scaled.

1. **Arcs (R3.3, R3.6):** `n = max(1, round(W / arcWidth))` and the actual width is `a = W / n`. Anchors sit at `x = i·a` for `i = 0…n`, so there is one at each end and all arcs are the same width.
2. **Cable curve (R3.2):** one parabola per arc, `y(t) = anchorY + 4·sag·t·(1−t)` with `t ∈ [0,1]`. At this scale it is indistinguishable from a catenary, and it is cheaper and simpler to compute. Slope: `dy/dx = 4·sag·(1−2t) / a`.
3. **Bulbs (R3.4, R3.5):** within each arc, bulbs are placed at `t_k = (k + 0.5) / bulbsPerArc`, for `k = 0…bulbsPerArc−1`. This keeps them symmetric and none lands on an anchor. Each bulb stores:
   `{ x, y, angle: atan(slope), colorIndex }`. It is drawn rotated by `angle` so its axis is perpendicular to the cable and it "hangs" from it.
4. **Colors (R4.3):** palette `[red, green, blue, yellow, warm white]`, assigned cyclically along the whole garland. Cyclic order guarantees no two adjacent bulbs share a color, including across arcs.

5. **Drawing the cable:** each arc's parabola is exactly a quadratic Bézier with its control point at the middle of the arc, `2·sag` below the anchors, so it is drawn with `quadraticCurveTo`.

**Vertical budget:** 3 (anchor) + 45 (sag) + ~28 (bulb) + ~15 (glow) ≈ 91 px, which fits in 100. All lengths scale together, so the budget holds for every size.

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

## 5. Animation (`animation.js` + `main.js`)

**Alternating cross-fade (R4.1, R4.2):** brightness is a **pure function of time**, with no per-bulb state.

- Parameters in `CONFIG.animation`: `hold` (≈2000 ms, one group fully lit) and `fade` (≈1000 ms, cross-fade); one half-cycle lasts `hold + fade`, a full cycle twice that. `dim` (≈0.08) is the brightness of the unlit group, so it reads as "off" glass but not dead.
- `phase(t)` ∈ [0,1] says how lit the **even** group is: 1 during the even hold, eased down to 0 during the fade (`(1 − cos(π·x)) / 2`, smooth at both ends), 0 during the odd hold, eased back up.
- `brightness(index, t) = dim + (1 − dim) · (index even ? phase(t) : 1 − phase(t))`. The two groups are exact complements, so the garland never looks dark (R4.2).
- **Sync across monitors (R4.5):** `t` is wall-clock time (`Date.now()`), not time since the window opened, so every garland is in the same phase.
- **Pause (R4.4):** pausing records `pausedAt`; a blend `p = min(1, (t − pausedAt) / fade)` (eased) moves every bulb from its current brightness to 1. When `p = 1` the loop stops (R6.2). Resuming restarts the loop, fading from fully lit back into the current phase over `fade`.
- **Loop (R6.1):** `requestAnimationFrame` capped at `1000/maxFps` ms between frames. If a frame comes too early, it is skipped.
- **Idle during holds (R6.3, risk 4):** during a hold nothing changes, so no frame is drawn. The loop draws only while fading; during a hold it waits with `setTimeout` until the next fade starts. This keeps CPU near zero most of the time.
- **Per-frame drawing:**
  1. `clearRect`.
  2. Cable: a cached layer in an offscreen canvas, regenerated only on resize.
  3. Bulbs: `save → translate → rotate → renderer.draw → restore`.
- **Crispness (R1.5):** `canvas.width = innerWidth · devicePixelRatio` and `ctx.scale(dpr, dpr)`. If `devicePixelRatio` changes, `renderer.prepare` is called again.

## 6. Rust ↔ WebView communication

| Direction | Mechanism | Use |
|-----------|-----------|-----|
| Rust → JS | event `animation:paused` `{ paused: bool }` | Pause/Resume from the tray |
| Rust → JS | event `garland:size` `{ size: "small" \| "medium" \| "large" }` | Size change from the tray (R10.2) |
| Rust → JS | initialization script: `window.__COZY__ = { size, paused }` | initial state of a new window, before `main.js` runs |
| Rust → JS | the window's native resize (DOM `resize` event) | repositioning after monitor changes |

- `withGlobalTauri: true` is used (`window.__TAURI__.event.listen`), so the frontend needs no bundling.
- Capability: `core:default`, only for `lights-*` windows.
- The WebView makes no calls back to Rust in the MVP.

## 7. Tray (R5)

- `TrayIconBuilder` with a custom icon.
  - On macOS it is a monochrome template (`icon_templated(…)`) so it adapts to a light or dark menu bar.
  - On Windows it is the full-color icon.
- Menu: **Pause Animation** (label switches to *Resume Animation*), a **Size** submenu with three check items (*Small*, *Medium*, *Large*; exactly one checked), a separator, and **Quit Cozy Lights**. *Quit* calls `app.exit(0)` (R5.3).
- Picking a size: save the setting, update the check marks, resize every garland window to the new strip height, then emit `garland:size` to all of them (R10.2).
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
| Writes to | `~/Library/Application Support/com.cozylights.app/settings.json` | `%APPDATA%\com.cozylights.app\settings.json`, plus the user's install folder |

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
│   ├── animation.js
│   └── bulbs.js
├── tests/                     node --test (garland, animation, config)
├── src-tauri/
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   ├── capabilities/default.json
│   ├── icons/                 app and tray icons
│   └── src/
│       ├── main.rs
│       ├── lib.rs             setup and startup
│       ├── garlands.rs        one window per monitor, monitor watcher
│       ├── placement.rs       position/size of a garland on its monitor
│       ├── settings.rs        garland size, settings.json
│       └── tray.rs            tray menu
└── .github/workflows/build.yml   macOS and Windows builds
```

## 10. Verification

- **Automated** (`node --test`):
  - Geometry: number and width of arcs for several `W`, anchors at both ends, symmetric bulbs, no adjacent repeated colors.
  - Animation: the two groups are always complementary; brightness within [dim, 1], continuous over time; holds are constant; pause ends with everything at 1.
- **Manual**, with a per-platform checklist in `tasks.md`: click-through, focus, Dock and taskbar, Spaces, scaling, resolution changes, CPU measured with Activity Monitor and Task Manager, and admin-free installation.

## 11. Risks

| # | Risk | Impact | Mitigation |
|---|------|--------|------------|
| 1 | Transparency on macOS uses a private API | Cannot be published on the Mac App Store | Accepted: distribution is via `.dmg` |
| 2 | On Windows, the transparent WebView2 renders a black background on some GPUs or versions | Breaks R1.4 | Test it **first** on the Windows PC (technical spike task) |
| 3 | A non-focusable window that still gets activated when shown on Windows | Breaks R2.2 | `focusable(false)` and show without activating. If that fails, apply the `WS_EX_NOACTIVATE` style via `windows-sys` |
| 4 | CPU/GPU cost of the WebView with an animated transparent window | Breaks R6.3 | Pre-rendered sprites, cached cable, 30 fps. If not enough, drop to 20 fps or redraw only the bulbs that change |
| 5 | The `work_area` or `focusable` API does not exist in the Tauri 2 version used | Blocks placement or focus handling | **Resolved:** both APIs exist in Tauri 2.13 |
| 6 | Without signing, Gatekeeper and SmartScreen scare other users | Installation friction | Document the steps. Signing is deferred to phase 007 |
| 7 | **Observed (preview 2, Windows, 3 monitors):** with mixed scaling, the OS rescales a window when it moves to another monitor | Garland wider than its monitor (breaks R1.6) | Position first, then size; read back and correct (§2) |
| 8 | One WebView per monitor multiplies the CPU/GPU cost | Breaks R6.3 with several monitors | R6.3 is measured with all monitors in use. Same mitigations as risk 4 |

## 12. Decisions made

| Question | Decision |
|----------|----------|
| Building for Windows | GitHub Actions (B) |
| Name | Cozy Lights (`com.cozylights.app`) |
| Language | Documentation, code and UI in English |
| Multiple monitors (rev. 2) | One window per monitor, watcher in Rust |
| Garland size (rev. 2) | One scale factor applied to every length; stored in `settings.json` |

## 13. Garland size (R10)

| Size | Factor | Arc width | Sag | Strip height | Arcs at 1920 px |
|------|--------|-----------|-----|--------------|-----------------|
| Small | 0.5 | 150 | 22.5 | 50 | 13 |
| Medium (default) | 0.7 | 210 | 31.5 | 70 | 9 |
| Large | 1.0 | 300 | 45 | 100 | 6 |

- **Frontend:** `config.js` exports `SIZES = { small: 0.5, medium: 0.7, large: 1 }` and `scaledConfig(config, size)`. `main.js` reads the initial size from `window.__COZY__.size` and listens to `garland:size`: it recomputes the layout and calls `renderer.prepare` again (the sprites depend on the bulb size).
- **Rust:** `settings.rs` has the same factors (`Size::factor()`) to compute the window height. A test in `tests/` reads `settings.rs` and checks that the factors and the base strip height match `config.js`, so the two copies cannot drift apart.
- **Settings file:** `settings.json` in `app_config_dir()`, e.g. `{ "size": "medium" }`. Read once at startup; written whenever the size changes. Missing, unreadable or invalid → default `medium`, no error shown (R10.4). Writing is best effort: if it fails, the size still applies for the current session.
