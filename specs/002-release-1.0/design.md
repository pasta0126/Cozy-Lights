# 002 — Release 1.0 · Design

**Status:** Revision 2 — approved (2026-12-03). Revision 1 approved 2026-12-03.

**Revision 2:** placement on top / desktop only (new §8; §1, §4 and §7 updated).
**Requirements:** [requirements.md](requirements.md) (approved)

## 1. Overview

```
lib.rs setup
 ├─ settings.rs   + autostartInitialized, checkUpdates          (R1.2, R1.4, R2.6)
 ├─ autostart.rs  tauri-plugin-autostart: enable on first run    (R1)
 ├─ updates.rs    background thread: GitHub latest release →     (R2)
 │                compare versions → notification + tray item
 ├─ garlands.rs   + placement layer: on top / desktop only        (R6)
 └─ tray.rs       [Download Cozy Lights X.Y.Z…] · Pause · Size ▸ · Show Lights ▸ ·
                  Start at Login ✓ · Check for Updates at Startup ✓ · Quit
```

New dependencies (all official Tauri plugins, except `ureq`):

| Crate | Use |
|-------|-----|
| `tauri-plugin-autostart` | Login item: LaunchAgent on macOS, `HKCU\…\Run` on Windows |
| `tauri-plugin-notification` | "Cozy Lights X.Y.Z is available" |
| `tauri-plugin-opener` | Open the release page in the default browser |
| `ureq` (with rustls) | One blocking HTTPS GET in a background thread; small, no async runtime |
| `semver` | Version comparison |

The WebView is unchanged: none of this needs JavaScript. The capability file stays `core:default` (the plugins are used from Rust only).

## 2. Start at login (R1)

- `tauri-plugin-autostart` with `MacosLauncher::LaunchAgent` (a plist in `~/Library/LaunchAgents`, no admin; it works for ad-hoc signed apps, unlike `SMAppService`, which expects a properly signed app).
- On Windows it writes `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\Cozy Lights` = the path of the running `.exe`. For the portable `.exe`, that is wherever the user keeps it; if they move it, the entry points to the old path (documented).
- **First run (R1.2, R1.4):** `settings.json` gets `autostartInitialized`. If it is missing or false: enable autostart, then set it to true. After that the app never enables it by itself; the tray item reads the **real** state from the plugin (`is_enabled()`) every time the menu is built, so a change made in the OS settings is respected.
- Tray item **Start at Login** (check): `enable()` / `disable()`, then refresh the check mark from `is_enabled()`. Errors leave the check mark showing the real state.
- macOS 13+ shows "Background Items Added" the first time. Documented (R4).
- **App Translocation (macOS):** a quarantined app opened straight from its download folder runs from a random read-only path; a login item pointing there breaks after a restart. If the executable path contains `/AppTranslocation/`, the first-run setup is postponed until a start from the real location. The install notes say to move the app to Applications first.
- Development builds (`debug_assertions`) never register themselves at login.

## 3. Update check (R2)

- In `setup`, if `checkUpdates` is on (default true), a thread is started (R2.5). It does **one** request (R2.1):
  `GET https://api.github.com/repos/pasta0126/Cozy-Lights/releases/latest`
  with `User-Agent: Cozy-Lights/<version>`, `Accept: application/vnd.github+json` and a 10 s timeout. No token, no personal data.
- `/releases/latest` ignores pre-releases and drafts, so release candidates never trigger the notice (R3.2).
- From the JSON, `tag_name` (e.g. `v1.1.0`) and `html_url` are read. `v` is stripped and the version parsed with `semver`; it is newer if `latest > running` (`CARGO_PKG_VERSION`). Pure function `newer_version(running, tag) -> Option<Version>`, unit tested (prefix `v`, equal, older, malformed, pre-release running version).
- Any error (network, non-200, rate limit, bad JSON, bad tag) → logged with `eprintln!`, nothing shown (R2.3).
- If newer: back on the main thread (`run_on_main_thread`):
  1. tray: insert at position 0 **Download Cozy Lights X.Y.Z…** plus a separator; click → `opener` opens `html_url`;
  2. notification via `tauri-plugin-notification`. On macOS, the plugin asks for permission first; if denied or failing, the error is ignored (R2.4).
- Tray item **Check for Updates at Startup** (check): saves `checkUpdates`. Turning it on takes effect at the next start; turning it off does not remove an already shown item.

## 4. Settings file

`settings.json` (same file as 001 §13):

```json
{ "size": "medium", "layer": "top", "autostartInitialized": true, "checkUpdates": true }
```

`settings.rs` becomes a small struct with `serde` defaults: every missing or invalid field falls back to its default on its own (001 R10.4). Saving writes the whole struct.

## 5. Release workflow (R3)

- `build.yml` keeps building on push/PR (artifacts in the run, as now).
- New `release.yml`, triggered by tags `v*`:
  1. checks that the tag (`vX.Y.Z[-pre]`) matches the version in `tauri.conf.json`, `Cargo.toml` and `package.json`;
  2. runs the tests, then builds macOS (universal `.dmg`) and Windows (NSIS + portable) as in `build.yml`;
  3. renames the assets (R3.3) and creates the GitHub Release with `gh release create`, notes from `CHANGELOG.md` (the `## [X.Y.Z]` section) followed by the shared install notes (`docs/install-notes.md`); `--prerelease` when the tag has a suffix.
- `permissions: contents: write` for that job only.
- Rust unit tests (`cargo test`) run in the macOS job (the Linux test job has no WebKit libraries).

## 6. Installation help (R4)

`docs/install-notes.md`, included in the README and in every release's notes. Per platform:

| Step | Windows | macOS |
|------|---------|-------|
| Download | Edge/Chrome may say the file "isn't commonly downloaded" → **…** → **Keep** → **Keep anyway** | — |
| Install / first launch | SmartScreen "Windows protected your PC" → **More info** → **Run anyway** | "Apple could not verify…" → **Done**, then **System Settings → Privacy & Security → Open Anyway** (on macOS 15+ right-click → Open no longer skips it). Terminal alternative: `xattr -dr com.apple.quarantine "/Applications/Cozy Lights.app"` |
| Antivirus | Rare false positive on unsigned files; report it / allow the file | — |
| Start at login | Can be turned off in **Settings → Apps → Startup** or Task Manager | "Background Items Added" notice; can be turned off in **System Settings → General → Login Items** |
| Notifications | — | One-time permission prompt; denying it is fine (tray item still shows updates) |
| Portable `.exe` | Needs WebView2 (built into Windows 11); start at login points to where the file is | — |
| Uninstall | **Settings → Apps → Cozy Lights → Uninstall**; settings in `%APPDATA%\com.cozylights.app` | Quit, delete the app; settings in `~/Library/Application Support/com.cozylights.app`; login item in `~/Library/LaunchAgents` |

Before uninstalling, turning off **Start at Login** in the tray removes the login item.

## 7. Risks

| # | Risk | Mitigation |
|---|------|------------|
| 1 | Notifications from an ad-hoc signed app on macOS may not show | R2.4: the tray item is enough |
| 2 | GitHub API rate limit (60 requests/hour per IP, unauthenticated) | One request per start; failures are silent |
| 3 | The Windows uninstaller leaves the `Run` entry if autostart was on | Documented (turn it off first); the entry points to a missing file and Windows ignores it |
| 4 | Users on an old preview never see 1.0 announced: previews have no update check | Accepted; the previews are only on the developer's machines |
| 5 | Desktop Only on Windows: **Win+D** may hide the garlands with every other window; a `HWND_BOTTOM` window is not a true desktop layer | Accepted (R6.6); verified in checklist P3 and documented. A true wallpaper layer (re-parenting to the shell's `WorkerW` window) is fragile across Windows versions and is not done |
| 6 | Desktop Only on macOS: windows at a level below normal may still be shown over the desktop icons | Fine: the garlands are click-through and sit at the top edge, away from icons |

## 8. Placement layer (R6)

- `Layer` enum in `settings.rs`: `Top` (default) and `Desktop`; stored as `"layer": "top" | "desktop"`, lenient like the other fields.
- Applied by `garlands.rs` to every window, both when it is created and when the choice changes:
  - **Top:** `set_always_on_bottom(false)`, then `set_always_on_top(true)` (macOS floating level; Windows `HWND_TOPMOST`).
  - **Desktop:** `set_always_on_top(false)`, then `set_always_on_bottom(true)` (macOS: level *below normal*, under every app window but above the wallpaper; Windows: the window is kept at `HWND_BOTTOM` of the z-order).
  - The order matters on macOS: each call sets the window level, so the last one wins.
- The builder no longer sets `always_on_top(true)` unconditionally; new windows (a monitor plugged in) get the current layer.
- Nothing changes in the WebView. The animation keeps running while covered; its cost is already low (the loop sleeps during holds).
