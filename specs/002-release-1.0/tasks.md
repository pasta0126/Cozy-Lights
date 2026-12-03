# 002 — Release 1.0 · Tasks

**Status:** Approved (2026-12-03)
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
- [ ] Version `1.0.0-rc.1`, tag `v1.0.0-rc.1` → pre-release built by the workflow.

### ✅ Checkpoint — RC verified
User installs the RC on Windows and macOS: 001 checklist (quick pass), checklists below, CPU measurement (001 T5.2).

### T3.4 · Release 1.0.0
- [ ] Version `1.0.0`, tag `v1.0.0` → release. Update the roadmap and close 001 and 002.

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
