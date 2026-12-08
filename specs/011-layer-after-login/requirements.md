# 011 — Lights stay on top after login · Requirements

**Status:** Approved (2026-12-08)
**Fixes:** 001 R2.3, 002 R6. Planned for **1.4.1**.

## Problem

Reported by the user on macOS (2026-12-08): with **Show Lights → On Top of Windows** chosen, after restarting the Mac the app starts at login and the garlands end up **below** other apps' windows. Picking *On Desktop Only* and then *On Top of Windows* again fixes it until the next restart.

That workaround works because the tray applies the placement again to every window, while at startup it is only set once, when each window is created (hidden), before the login session has finished starting. The placement is then lost and nothing applies it again.

## Scope

**Included:** the garlands keep the chosen placement after login, after waking from sleep and after monitor changes, without the user doing anything.
**Excluded:** full-screen apps (001 R2.6 is unchanged), any new setting or tray item.

---

## R1 — The placement holds

- **R1.1** WHEN a garland window is created (at startup, at login, or for a monitor plugged in later), the system SHALL apply the current placement (002 R6) **after** the window is shown, as well as when it is built.
- **R1.2** WHILE the app is running, the system SHALL apply the current placement again to every garland at least every **2 seconds**, so that IF the operating system loses it (login, waking from sleep, a monitor or Space change), THEN it is back within 2 seconds without the user doing anything.
- **R1.3** Applying the placement again SHALL NOT steal focus, change the window's size or position, flicker, or restart the animation (001 R2, 001 R6 still hold).
- **R1.4** The CPU cost SHALL stay negligible: 001 R6.3 still holds.

## R2 — Nothing else changes

- **R2.1** Changing the placement from the tray (002 R6.2) SHALL keep working as today, applied immediately.
- **R2.2** On Desktop Only SHALL keep the garlands below every app window (002 R6.1); R1 also applies to it.
