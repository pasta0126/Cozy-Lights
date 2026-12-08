# 011 — Lights stay on top after login · Tasks

**Status:** Approved (2026-12-08)

### T1 · Apply the placement after show
- [x] `create_window` calls `apply_layer` after `window.show()` (design §2).

**Covers:** R1.1

### T2 · Re-assert the placement on macOS
- [x] `reassert_layer` at the end of `sync`, macOS only, silent on errors (design §2).

**Covers:** R1.2–R1.4, R2.1, R2.2

### T3 · Release 1.4.1
- [x] Tests pass, CHANGELOG, version; publish `v1.4.1`.

## Checklist (user, macOS)

| # | Check | Req. |
|---|-------|------|
| N1 | On Top of Windows, restart the Mac: the lights stay above other windows without touching the tray | R1.1, R1.2 |
| N2 | Sleep and wake, plug or unplug a monitor: the lights stay on top | R1.2 |
| N3 | On Desktop Only, restart: the lights stay below app windows | R2.2 |
| N4 | No focus stealing, no flicker, CPU still low; switching from the tray still works at once | R1.3, R1.4, R2.1 |
