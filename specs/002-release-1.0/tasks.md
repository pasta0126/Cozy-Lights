# 002 — Release 1.0 · Tasks

**Status:** Done (2026-12-03), released as 1.0.0. Revision 2 approved 2026-12-03; revision 1 approved 2026-12-03.

**Revision 2:** T2.4 (on top / desktop only) and release candidate 2.
**Requirements:** [requirements.md](requirements.md) · **Design:** [design.md](design.md)

## Phase 1 — Finish 001

### T1.1 · 001 leftovers
- [x] 001 T4.2: detect `devicePixelRatio` changes (`matchMedia`) → re-prepare sprites, resize canvas, rebuild cable.
- [x] 001 T5.1: `tauri.conf.json` bundle targets `dmg` + `nsis` (no `msi`), `signingIdentity: "-"`, `nsis.installMode: "currentUser"`, WebView2 download bootstrapper.

**Covers:** R3.4 · **Done when:** CI builds pass with the new bundle settings.

## Phase 2 — Features

### T2.1 · Settings struct
- [x] `settings.rs`: struct with `size`, `autostartInitialized`, `checkUpdates`, per-field defaults; `cargo test` for missing/invalid fields.

**Covers:** R1.4, R2.6 · **Done when:** `cargo test` passes.

### T2.2 · Start at login
- [x] `tauri-plugin-autostart` (LaunchAgent on macOS); enable on first run; tray check item **Start at Login** reading the real state.

**Covers:** R1.1–R1.5, R5.2 · **Done when:** checklist L1–L4 pass.

### T2.3 · Update check
- [x] `updates.rs`: background request, `newer_version()` + unit tests, tray item **Download Cozy Lights X.Y.Z…**, notification, silent failures.
- [x] Tray check item **Check for Updates at Startup**.

**Covers:** R2.1–R2.7, R5.1, R5.3 · **Done when:** `cargo test` passes and checklist U1–U4 pass.

### T2.4 · On top or desktop only (revision 2)
- [x] `settings.rs`: `Layer` (`top` default, `desktop`), lenient parsing + tests.
- [x] `garlands.rs`: apply the layer at creation and on change (design §8).
- [x] `tray.rs`: **Show Lights** submenu (*On Top of Windows* / *On Desktop Only*).
- [x] `docs/install-notes.md`, README and CHANGELOG: the option, and the Win+D result (P3).

**Covers:** R5.4, R6.1–R6.6 · **Done when:** `cargo test` passes and checklist P1–P4 pass.

## Phase 3 — Release

### T3.1 · Release workflow
- [x] `release.yml` on tags `v*`: version check, tests, builds, renamed assets, GitHub Release (pre-release for suffixed tags).
- [x] `cargo test` in the macOS job of `build.yml`.
- [x] `CHANGELOG.md` with `## [1.0.0]`.

**Covers:** R3.2, R3.3

### T3.2 · Installation help
- [x] `docs/install-notes.md` (design §6), linked from the README; README install section rewritten.

**Covers:** R4.1–R4.3

### T3.3 · Release candidate
- [x] Version `1.0.0-rc.1`, tag `v1.0.0-rc.1` → pre-release built by the workflow.

### T3.3b · Release candidate 2 (revision 2)
- [x] ~~Tag `v1.0.0-rc.2` with T2.4 → pre-release.~~ Tagged, then its build was cancelled while queued: the user approved releasing 1.0.0 directly (same code).

### ✅ Checkpoint — RC verified
**Passed (2026-12-03)** with rc.1: L1–L4 OK, 001 quick pass OK, CPU not noticeable (running or paused), install warnings match the notes. P3 passed on 1.0.0 (Windows: Win+D keeps the garlands visible in Desktop Only; documented in 1.0.1). U2–U4, P1, P2 and P4 passed on 1.0.0 (2026-12-03). U1 passed (2026-12-03): the 1.0.1 portable build showed "Download Cozy Lights…" at the top of the menu and opened the latest release. The Windows portable build may show no notification (Windows drops toasts from an unregistered exe); the tray item is the reliable signal, as R2.4 allows. Still to confirm: macOS *Show Desktop* in Desktop Only (not tested).
User installs the RC on Windows and macOS: 001 checklist (quick pass), checklists below, CPU measurement (001 T5.2).

### T3.4 · Release 1.0.0
- [x] Version `1.0.0`, tag `v1.0.0` → release. Update the roadmap and close 001 and 002.

**Covers:** R3.1

---

## Manual verification checklist

| # | Check | Req. |
|---|-------|------|
| L1 | First launch turns on start at login (tray item checked; entry visible in OS login items / startup apps) | R1.1, R1.2 |
| L2 | Log out and in: the garlands appear, nothing takes focus | R1.1, R1.5 |
| L3 | Unchecking **Start at Login** removes it; relaunching the app does not turn it back on | R1.3, R1.4 |
| L4 | Turning it off in the OS settings is reflected in the tray item | R1.4 |
| U1 | With an older build installed (e.g. the RC once 1.0.0 is out, or a `0.9.0` test build), launching shows the notification and the tray item; clicking opens the release page | R2.1, R2.2 |
| U2 | Up to date: nothing shown | R2.2 |
| U3 | No network: nothing shown, garlands normal | R2.3, R2.5 |
| U4 | **Check for Updates at Startup** off → no request at the next start | R2.6 |
| P1 | *On Desktop Only*: every app window covers the garlands; the garlands still show over the bare desktop, on every monitor | R6.1, R6.2 |
| P2 | Switching back to *On Top of Windows* puts them above windows again at once; the choice is kept after Quit + relaunch | R6.2, R6.4 |
| P3 | *On Desktop Only* + Windows **Win+D** / macOS *Show Desktop*: note whether the garlands stay visible (document the result) | R6.6 |
| P4 | In both placements: click-through, no focus stealing, a newly plugged-in monitor gets the current placement | R6.5 |

## Traceability

| Requirement | Tasks |
|-------------|-------|
| R1.1–R1.5 | T2.2 |
| R1.4, R2.6 | T2.1 |
| R2.1–R2.7 | T2.3 |
| R3.1 | T3.4 |
| R3.2, R3.3 | T3.1 |
| R3.4 | T1.1, Checkpoint |
| R4.1–R4.3 | T3.2 |
| R5.1–R5.3 | T2.2, T2.3 |
| R5.4, R6.1–R6.6 | T2.4 |
