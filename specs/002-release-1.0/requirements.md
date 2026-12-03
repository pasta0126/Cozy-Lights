# 002 — Release 1.0 · Requirements

**Status:** Revision 2 — approved (2026-12-03). Revision 1 approved 2026-12-03.

**Revision 2:** new R6 (lights on top of all windows, or on the desktop only), asked for after rc.1. Changed: Goal, Scope, R5. New: R6.
**Depends on:** [001 — MVP: Top mode](../001-mvp-top-mode/) (Checkpoints 1 and 2 passed on 2026-12-03)

## Goal

Ship **Cozy Lights 1.0.0** on GitHub Releases: the 001 garland, plus starting with the system, a choice between showing the lights on top of everything or only on the desktop, a startup check for new versions, and clear instructions for the warnings an unsigned app gets on Windows and macOS.

## Scope

**Included:** start with the system (on by default), on-top / desktop-only placement, update check against GitHub Releases at every start, an automated release workflow, install/first-launch documentation, version 1.0.0.

**Excluded:** code signing by a recognized authority (Windows Authenticode, Apple Developer ID/notarization), app stores (Microsoft Store, Mac App Store), self-updating (download/install is done by the user), anything not listed in 001.

**Decided (2026-12-03):** distribution only through GitHub Releases for now. Windows builds stay **unsigned**; macOS builds stay **ad-hoc signed**. A self-signed Windows certificate was considered and rejected: SmartScreen treats it like an unsigned file ("Unknown publisher"), so it adds nothing for users. Signing returns if the app goes to the stores (phase 008).

---

## R1 — Start with the system

*As a user, I want the lights to come on by themselves when I log in.*

- **R1.1** The system SHALL be able to start automatically when the user logs in, on macOS and Windows, without administrator rights.
- **R1.2** WHEN the app runs for the first time, the system SHALL turn starting at login **on**.
- **R1.3** The tray menu SHALL include a check item **Start at Login** that shows and toggles the current state.
- **R1.4** After the first run, the system SHALL NOT turn starting at login back on by itself: the user's choice (in the tray, or in the OS settings) is respected.
- **R1.5** WHEN the app starts at login, it SHALL NOT steal focus or show anything other than the garlands and the tray icon (001 R2.2 still applies).

## R2 — Update check

*As a user, I want to know when a new version is out, without the app installing anything by itself.*

- **R2.1** WHEN the app starts, the system SHALL ask GitHub, once, for the latest **published (non-pre-release)** version of Cozy Lights. It SHALL NOT check again while running.
- **R2.2** IF that version is newer than the running one, THEN the system SHALL:
  - show a system notification once for this start: *"Cozy Lights X.Y.Z is available"*;
  - add an item at the top of the tray menu, **Download Cozy Lights X.Y.Z…**, that opens the release page in the default browser.
- **R2.3** IF the check fails (no network, GitHub unavailable, rate limit, unexpected answer), THEN the system SHALL show nothing and try again at the next start.
- **R2.4** IF notifications are not allowed or fail, THEN the tray item alone SHALL suffice.
- **R2.5** The check SHALL run in the background and SHALL NOT delay the garlands.
- **R2.6** The tray menu SHALL include a check item **Check for Updates at Startup**, on by default and remembered. WHEN it is off, the system SHALL NOT contact GitHub.
- **R2.7** The system SHALL never download or install anything by itself.

## R3 — Release 1.0.0

- **R3.1** The app version SHALL be **1.0.0**.
- **R3.2** Pushing a tag `vX.Y.Z` SHALL build the macOS and Windows artifacts and publish a GitHub Release with them. A tag with a pre-release suffix (`vX.Y.Z-rc.N`) SHALL publish a **pre-release**, which the update check ignores (R2.1).
- **R3.3** Release assets SHALL have stable, readable names: `CozyLights-X.Y.Z-macos-universal.dmg`, `CozyLights-X.Y.Z-windows-setup.exe`, `CozyLights-X.Y.Z-windows-portable.exe`.
- **R3.4** The pending 001 work SHALL be finished before 1.0.0: 001 T4.2 (display scale changes), T5.1 (admin-free bundle settings, final tray icons) and T5.2 (checklist and CPU measurement).

## R4 — Installation help

*As a user, I want to know what warnings I will see and how to get past them.*

- **R4.1** The README and every release's notes SHALL explain, per platform, the warnings that may appear when downloading, installing, first launching and starting at login, and how to get past each one.
- **R4.2** They SHALL also explain how to uninstall completely, including the settings file and the login item.
- **R4.3** They SHALL say why the warnings appear (no paid signing certificate) and that the app needs no special permissions and only contacts GitHub to check for new versions.

## R5 — Changes to 001

- **R5.1** 001 R9.4 ("nor connect to the network") is amended: the app SHALL make **only** the R2 version check, an HTTPS request to `api.github.com`, and only when R2.6 is on.
- **R5.2** 001 R9.5 is amended: besides `settings.json`, the app writes the login item (macOS: a LaunchAgent in `~/Library/LaunchAgents`; Windows: a value under `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`). Both are in the user's scope and need no administrator rights.
- **R5.4** 001 R2.3 ("stay above regular windows") applies only WHILE the placement is *On Top of Windows* (R6).
- **R5.3** On macOS, the first notification may make the system ask for permission to show notifications. This is the only permission prompt the app can cause (001 R9.4).

## R6 — On top or on the desktop only

*As a user, I want to choose whether the lights are always visible or only decorate my desktop, so they do not cover my apps if I prefer.*

- **R6.1** The system SHALL offer two placements for the garlands:
  - **On Top of Windows**: above regular windows of other apps (001 R2.3). This is the behavior so far.
  - **On Desktop Only**: above the wallpaper, **below every app window**, so the lights are only seen where the desktop is uncovered.
- **R6.2** The tray menu SHALL include a **Show Lights** submenu with these two options, the current one checked. WHEN the user picks one, the system SHALL apply it immediately to the garlands on every monitor.
- **R6.3** The default SHALL be **On Top of Windows**.
- **R6.4** The choice SHALL be remembered across restarts, in the settings file.
- **R6.5** In both placements, every 001 R2 rule still applies: click-through, no focus stealing, no Dock icon or taskbar button.
- **R6.6** On Desktop Only, 001 R2.3 does not apply. The garlands MAY be hidden by OS gestures that hide or move every window to reveal the desktop (e.g. Windows **Win+D**, macOS *Show Desktop*); this is accepted and documented if it happens.

## Decisions made during review

| Question | Decision |
|----------|----------|
| Distribution | GitHub Releases only; stores maybe later (phase 008) |
| Signing | None on Windows; ad-hoc on macOS; self-signed rejected (no effect on SmartScreen) |
| Start at login | On by default on first run, toggle in the tray |
| Update notice | Notification once per start + tray item; no self-updating |
| Placement (rev. 2) | On Top of Windows (default) or On Desktop Only, from the tray; remembered |
