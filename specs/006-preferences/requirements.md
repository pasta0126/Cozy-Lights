# 006 — Preferences · Requirements

**Status:** Approved (2026-12-03)
**Builds on:** 001, 002. Released together with [004](../004-full-mode/) as **1.1.0**.

## Goal

Let users tune how the lights look: colors, how many bulbs, how fast they alternate and how much they glow.

## Scope

**Included:** four new settings in the tray, all remembered and applied at once to every monitor.
**Excluded:** a settings window, custom colors (picking any RGB), per-monitor settings, new animation patterns (phase 005).

---

## R1 — Color theme

- **R1.1** The tray SHALL include a **Colors** submenu with these themes:

| Theme | Colors |
|-------|--------|
| **Classic** (default) | red, green, blue, yellow, warm white (the 1.0 colors) |
| **Warm White** | warm white only |
| **Cool White** | cool white only |
| **Red & Green** | red, green |
| **Blue & White** | blue, cool white |

- **R1.2** In multi-color themes, no two adjacent bulbs SHALL share a color (001 R4.3). In single-color themes all bulbs are the same color; 001 R4.3 is amended accordingly.

## R2 — Bulbs per arc

- **R2.1** The tray SHALL include a **Bulbs per Arc** submenu: **3**, **4** (default, as decided in 001 Checkpoint 2), **5**, **6**.
- **R2.2** Every size (Small / Medium / Large) and both edge modes (004) SHALL fit every value without bulbs overlapping.

## R3 — Animation speed

- **R3.1** The tray SHALL include a **Speed** submenu:

| Speed | Lit (hold) | Cross-fade |
|-------|-----------|-----------|
| **Slow** | about 4 s | about 1.5 s |
| **Normal** (default) | about 2 s | about 1 s |
| **Fast** | about 1 s | about 0.5 s |

- **R3.2** WHEN the speed changes, the bulbs SHALL move smoothly to the new rhythm, without a sudden jump. All monitors stay in sync (001 R4.5).

## R4 — Glow

- **R4.1** The tray SHALL include a **Glow** submenu: **Soft**, **Normal** (default, the 1.0 look), **Strong**. It changes how bright the halo around lit bulbs is; the bulb itself and the dim "off" state are unchanged.

## R5 — Common rules

- **R5.1** Every choice SHALL be applied at once to every monitor and remembered across restarts in the settings file. Missing or invalid values fall back to the default (001 R10.4).
- **R5.2** The defaults SHALL reproduce the 1.0 look exactly.
- **R5.3** None of these settings SHALL affect click-through, focus or performance targets (001 R2, R6).
