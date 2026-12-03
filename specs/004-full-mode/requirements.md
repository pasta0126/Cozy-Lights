# 004 — Full mode (all four edges) · Requirements

**Status:** Approved (2026-12-03)
**Builds on:** 001 (Top mode), 002 (1.0). Released together with [006](../006-preferences/) as **1.1.0**.

## Goal

Let the garland run along **all four edges** of each monitor, like a decorated frame, as an alternative to the top edge only.

## Scope

**Included:** a Top / Full choice in the tray, the frame-shaped garland on every monitor, its geometry and drawing.
**Excluded:** a different shape per edge, per-monitor choices, corners with special decorations.

---

## R1 — Choosing the edges

- **R1.1** The tray menu SHALL include an **Edges** submenu with **Top Only** and **All Edges**, the current one checked.
- **R1.2** WHEN the user picks one, the system SHALL apply it immediately to the garlands on every monitor.
- **R1.3** The default SHALL be **Top Only** (the 1.0 behavior). The choice SHALL be remembered across restarts.

## R2 — Full mode shape

Visual reference: every edge is drawn like the top edge, turned to face the center of the screen.

- **R2.1** In Full mode, the garland SHALL run along the top, right, bottom and left edges of each monitor's **work area** (inside the macOS menu bar and Dock, and the Windows taskbar).
- **R2.2** On every edge, the cable SHALL hang in equal arcs that **bow toward the center** of the screen, with the same arc width and sag as Top mode for the current size (001 R3.6, R10).
- **R2.3** Every bulb SHALL point **toward the center**, perpendicular to the cable at its position (001 R3.4, rotated per edge).
- **R2.4** The cable SHALL be continuous around the frame, anchored at the **four corners**. Near each corner the cable SHALL run straight along the edge, without bulbs, so that bulbs of two edges never overlap at a corner.
- **R2.5** Bulbs per arc, colors, sizes, animation and every other setting SHALL behave as in Top mode. No two adjacent bulbs SHALL share a color, also across corners and where the frame closes (with multi-color themes, 006; with two-color themes the closing pair may match when the number of bulbs is odd).
- **R2.6** In Top Only mode the garland SHALL look exactly as in 1.0.

## R3 — Never get in the way (unchanged)

- **R3.1** In Full mode every 001 R2 and 002 R6 rule still applies: clicks pass through everywhere, including the middle of the screen; no focus stealing; on top of windows or desktop only as chosen.
- **R3.2** The performance targets of 001 R6 SHALL also hold in Full mode (at most 30 fps, nothing drawn while holding still or paused, CPU impact not noticeable).
