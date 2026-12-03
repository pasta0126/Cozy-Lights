# 010 — Snowfall · Requirements

**Status:** Approved (2026-12-03)
**Builds on:** 001, 004, 005, 006, 003 (snowflake artwork). Planned for **1.4.0**.

## Goal

A gentle snowfall that comes **from the lights themselves**: small snowflakes drop from the bulbs of the top edge, drift down with a slight spin and fade away before reaching a third of the screen. Something nice to look at, that can be switched on or off.

## Scope

**Included:** a **Snowfall** on/off item in the tray, the falling snowflakes on every monitor, the taller Top-mode window it needs, remembered choice.
**Excluded:** snow piling up, snow from the side and bottom edges, wind, an intensity setting, snow in the About window (009 has its own).

The decisions below were made on the user's behalf (2026-12-03); they can be changed in review or after trying a build.

---

## R1 — Switching it on and off

- **R1.1** The tray SHALL include a **Snowfall** check item. The default SHALL be **off**, so nothing changes for anyone who does not turn it on.
- **R1.2** WHEN the user turns it on, snowflakes SHALL start appearing within a second on every monitor. WHEN the user turns it off, no new snowflakes SHALL appear and the ones already falling SHALL finish fading out.
- **R1.3** The choice SHALL be remembered across restarts.

## R2 — How the snow looks

- **R2.1** Snowflakes SHALL start at the bulbs of the **top edge** (in both Top Only and All Edges modes), each one at a random bulb and a random moment, as if shaken off the lights.
- **R2.2** Each snowflake SHALL have its own random **size** (from tiny to about two thirds of a bulb's height), **falling speed** (slow to moderate; smaller ones tend to be slower), a slight **sideways sway** and a small, slow **rotation**.
- **R2.3** Snowflakes SHALL **fade out as they fall** and SHALL have disappeared completely before going lower than **30 % of the screen height** (measured from the top of the work area). Each one may fade out earlier, at a random depth, so the snow does not end in a hard line.
- **R2.4** Snowflakes SHALL be white, drawn from the snowflake artwork of 003 (four designs); the tiniest MAY be simple soft dots. They do not follow the color theme, the effects or the Glow setting.
- **R2.5** The snowfall SHALL be light and calm: a few snowflakes at a time per arc, never a blizzard, the same density at every size and number of bulbs.
- **R2.6** Each monitor SHALL have its own random snowfall; monitors do not need to match.

## R3 — Pause

- **R3.1** WHILE the animation is paused (001 R4.4), no new snowflakes SHALL appear; the falling ones finish and fade out, and then nothing is redrawn (001 R6.2).

## R4 — Never get in the way

- **R4.1** WHILE snowfall is on in Top Only mode, the garland window SHALL be tall enough for the snow (30 % of the work area); it stays transparent and click-through everywhere (001 R2). WHILE it is off, the window keeps its usual height.
- **R4.2** The 001 R6 performance rules SHALL still hold: at most 30 fps; with snowfall on the CPU use SHOULD stay low (target: under 5 % on a modern machine, to be measured); with it off, nothing changes.
- **R4.3** Snowflakes SHALL be drawn under the bulbs, so they never cover a light.
