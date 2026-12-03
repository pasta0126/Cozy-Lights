# 003 — Bulb styles and ornaments · Requirements

**Status:** Approved (2026-12-03)
**Builds on:** 001, 004, 005, 006. Planned for **1.3.0**.

## Goal

Give the garland variety: several **bulb styles** drawn from images, and optional **ornaments** (baubles, candy canes, a Tió…) hanging between the lights.

## Scope

**Included:** image-based bulbs (replacing the code-drawn bulb), a **Bulb Style** submenu, an **Ornaments** submenu, the artwork in `assets/bulbs/` and `assets/ornaments/` prepared for the app, remembered choices.
**Excluded:** bulbs or ornaments from the user's own image files, ornaments that move (swinging), ornaments on the side and bottom edges, per-monitor choices, sound (007). Rejected artwork (`strawberry-v1`, `mistletoe-v1`, and since 1.3.1 `strawberry`, `star`) is not shipped.

The decisions below were delegated by the user on 2026-12-03; they can be changed in review or after trying a build.

---

## R1 — Bulb style

- **R1.1** The tray SHALL include a **Bulb Style** submenu with these styles, the current one checked:

| Style | Artwork |
|-------|---------|
| **Classic** (default) | C9 teardrop (`c9.png`) |
| **Globe** | round G40 (`g40.png`) |
| **Star** | pointed faceted star (`star-faceted.png`) |
| **Bell** | bell-shaped bulb (`bell-light.png`) |
| **Mix** | all of the above, repeating in this order along the garland |

*Amended for 1.3.1 (user review, 2026-12-03):* the Strawberry (hard to read) and the puffy Star are removed; the faceted star is now just **Star**. A saved `star` shows the faceted star; a saved `strawberry` falls back to Classic (R4.1).

- **R1.2** Every style SHALL be drawn from its image: the glass takes the bulb's color from the current theme (006 R1); the socket keeps its own green. The code-drawn bulb of 1.0 is retired, so the default look changes slightly (the user's choice, 2026-12-03); 006 R5.2 and 004 R2.6 are amended accordingly.
- **R1.3** Every style SHALL keep the lit/dim behavior of every effect (005), the halo of the **Glow** setting (006 R4) and the color rules of 006 R1.2 and 004 R2.5.
- **R1.4** Every style SHALL hang from the cable by its socket, at the same positions and angles as today (001 R3.4, 004 R2.3), and SHALL fit every size and every **Bulbs per Arc** value in both edge modes without bulbs overlapping (006 R2.2). Wider styles (Globe, Star, Bell) MAY be drawn a little smaller than Classic to achieve this, but all styles SHALL look about the same height.
- **R1.5** WHEN the user picks a style, the system SHALL apply it at once on every monitor. The choice SHALL be remembered across restarts.

## R2 — Ornaments

> **Suspended in 1.3.2** (user's decision, 2026-12-03): the **Ornaments** submenu is hidden and no ornaments are drawn, whatever the saved choice, until we decide how and where they should appear. The code, tests and artwork stay in the repository; the requirements below describe the 1.3.0–1.3.1 behavior.

- **R2.1** The tray SHALL include an **Ornaments** submenu with these sets, the current one checked:

| Set | Ornaments |
|-----|-----------|
| **None** (default) | — |
| **Classic** | baubles, bells, snowflakes |
| **Sweets** | candy canes, gingerbread cookies |
| **Woodland** | mini trees, holly |
| **Catalan** | one Tió and one caganer (R2.9) |
| **All** | every ornament above |

- **R2.2** Ornaments SHALL hang from the points where two arcs meet (the cable's hooks), at most one ornament per hook, hanging straight down **on a thread**. *Amended for 1.3.1:* every ornament always hangs on a visible thread, at every size, edge mode and **Bulbs per Arc** value, and all the ornaments of a garland hang at the same length.
- **R2.3** Ornaments SHALL appear **only on the top edge**, in both Top Only and All Edges modes: things hang by gravity, and an upside-down caganer would look wrong. The side and bottom edges keep only lights.
- **R2.4** Along the garland, the ornaments of the chosen set SHALL follow a fixed, varied sequence: never the same ornament (type and variant) twice in a row, and the different types of the set spread evenly.
- **R2.5** Ornaments are not lights: they SHALL stay fully visible and SHALL NOT follow the effects (005) or the Glow setting (006 R4). They do not move.
- **R2.6** Baubles, bells and snowflakes SHALL take their main color from the current theme (006 R1), so they match the lights; their gold, red and green details keep their own colors. Every other ornament keeps its own colors.
- **R2.7** Ornaments SHALL be a little taller than a bulb (about 1.3×) and SHALL NOT overlap the bulbs, at every size and every **Bulbs per Arc** value.
- **R2.8** WHEN the user picks a set, the system SHALL apply it at once on every monitor. The choice SHALL be remembered across restarts.
- **R2.9** The Tió and the caganer are special: each garland (one per monitor) SHALL have **exactly one Tió and one caganer**, never more, like the caganer hidden in a nativity scene. Their hooks and their variants SHALL be picked **at random** at startup and every time the user picks the **Catalan** or **All** set; they then stay where they are (also when the screen changes size, as long as those hooks still exist). They SHALL never share a hook. With **Catalan** every other hook stays empty; with **All** the other hooks get the remaining ornaments (R2.4). IF the top edge has only one hook, THEN only one of them is shown, chosen at random.

## R3 — Artwork

- **R3.1** The images in `assets/bulbs/` and `assets/ornaments/` are the source artwork. The app SHALL use versions prepared from them (each bulb or ornament cut out on its own, sized for display), and the source images SHALL stay in the repository so they can be prepared again.
- **R3.2** Bulbs SHALL look alike: the same socket size and the same hanging point, even where the source images differ slightly (`star.png` and `bell-light.png` have different sockets).
- **R3.3** All artwork SHALL be original to the project (00-product principle 4).

## R4 — Common rules

- **R4.1** Missing or invalid saved values SHALL fall back to the defaults (001 R10.4).
- **R4.2** None of this SHALL affect click-through, focus or the performance targets (001 R2, R6): drawing a frame SHALL cost about the same as today, whatever the style and ornaments.
- **R4.3** IF an image fails to load, THEN the system SHALL keep running and show the lights with the Classic style and no ornaments.
