# 005 — Light effects (programs) · Requirements

**Status:** In review (2026-12-03)
**Builds on:** 001, 004, 006. Planned for **1.2.0**.

## Goal

Like real Christmas light controllers, offer several **programs** (effects), plus two modes that go through all of them: in order or at random.

## Scope

**Included:** the effects below, *Cycle All* and *Shuffle*, an **Effect** submenu, remembered choice.
**Excluded:** user-made effects, music sync, per-monitor effects, sound (007).

---

## R1 — Effects

The tray SHALL include an **Effect** submenu with these effects. "Dim" is the faint "off" glow of 1.0 (001 §5); no effect turns bulbs completely black.

| Effect | What it does |
|--------|--------------|
| **Alternate** (default) | Even and odd bulbs cross-fade (the 1.0 effect, 001 R4.1). |
| **Twinkle** | Each bulb fades on and off at random moments, independently; at least half are lit at any time. |
| **Chase** | A "3 lit, 1 dim" pattern that steps along the garland, so the lights seem to run. Each step is a quick fade. |
| **Waves** | A smooth wave of brightness travels along the garland. |
| **Breathe** | All bulbs slowly fade up and down together. |
| **Breathe & Flash** | Two slow breaths, then three short on/off flashes, then again. |
| **Fill** | Bulbs light up one by one until all are lit, hold, then go dim one by one. |
| **Steady** | All bulbs lit, no animation. |
| **Cycle All** | Plays every effect above (except Steady) in order, about 30 s each. |
| **Shuffle** | Like Cycle All, but picks the next effect at random (never the same twice in a row). |

- **R1.1** WHEN the user picks an effect, the system SHALL switch to it smoothly (no sudden jump) on every monitor.
- **R1.2** In *Cycle All* and *Shuffle*, the change from one effect to the next SHALL also be a smooth blend.
- **R1.3** The choice SHALL be remembered across restarts. The default, *Alternate*, keeps the 1.0 look.

## R2 — Shared behavior

- **R2.1** **Speed** (006 R3) SHALL apply to every effect: *Slow* takes about twice as long and *Fast* about half as long as *Normal*.
- **R2.2** All monitors SHALL show the same effect at the same moment (001 R4.5), including *Twinkle* and *Shuffle*.
- **R2.3** **Pause** (001 R4.4) SHALL still light every bulb steadily, whatever the effect.
- **R2.4** Colors, bulbs per arc, edges, size and glow SHALL work with every effect.
- **R2.5** Flashes (*Breathe & Flash*) SHALL be short and soft-edged, not strobing: at most about 3 flashes per second.

## R3 — Performance

- **R3.1** The 30 fps cap (001 R6.1) stays. Effects that change all the time draw continuously, so the CPU impact SHALL be measured with *Cycle All* on all monitors in Full mode, and SHOULD remain not noticeable (001 R6.3). *Steady* and *Alternate* holds draw nothing.
