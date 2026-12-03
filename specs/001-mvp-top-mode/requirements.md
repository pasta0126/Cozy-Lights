# 001 — MVP: Top mode · Requirements

**Status:** Revision 2 — pending approval (2026-12-03). Revision 1 approved 2026-12-02.

**Revision 2** (after testing preview 2 on a 3-monitor Windows PC): the garland now appears on **every monitor** (was: primary only), there are **three garland sizes** chosen from the tray, the chosen size is **remembered**, and the animation is an **even/odd alternating cross-fade** instead of random twinkling. Changed: Goal, Scope, R1.1–R1.3, R3.6, R4.1, R4.2, R5.2, R7.1, R7.2, R9.5. New: R1.6, R4.5, R10.

## Goal

Validate the technically risky part (a transparent, always-on-top, click-through window on macOS and Windows) with a working garland along the top edge of every monitor.

## Scope

**Included:** Top mode (top edge, festoon-shaped garland) on every connected monitor, three garland sizes, alternating animation, tray menu, placeholder bulbs drawn in code.

**Excluded:** Full mode (all edges), image-based bulbs (phase 002), configurable patterns, sound, persistent preferences other than the garland size, launch at login, signed installers.

---

## R1 — Display the garland

*As a user, I want to see a garland of lights at the top of each of my screens to decorate my desktop.*

- **R1.1** WHEN the app starts, the system SHALL display a garland across the full width of the top edge of **every connected monitor**, one garland per monitor.
- **R1.2** WHERE the platform is macOS, the garland SHALL appear right below the menu bar on each monitor that shows one, and flush with the top edge on monitors that do not.
- **R1.3** WHERE the platform is Windows, the garland SHALL appear flush with the top edge of each monitor (or below the taskbar if it is docked at the top of that monitor).
- **R1.4** Outside the bulbs and the cable, the garland SHALL be fully transparent: no background, frame, shadow or title bar.
- **R1.5** The garland SHALL render crisply on high-density displays (Retina / Windows display scaling).
- **R1.6** Each garland SHALL stay entirely within its own monitor, also when monitors use different scaling factors (e.g. 100% and 150%).

## R2 — Never get in the way

*As a user, I want the lights not to interfere with what I'm doing.*

- **R2.1** Clicks, scrolling and mouse movement over the garland SHALL reach the window or desktop underneath.
- **R2.2** The garland SHALL NOT steal keyboard focus at any time, including at startup.
- **R2.3** The garland SHALL stay above regular windows of other apps.
- **R2.4** The app SHALL NOT show a Dock icon (macOS) or a taskbar button (Windows).
- **R2.5** WHERE the platform is macOS, the garland SHALL be visible on every Desktop (Space).
- **R2.6** In the MVP, the garland SHALL only be visible on the regular desktop. It does not need to appear on top of full-screen apps.

## R3 — Top mode: garland shape

*As a user, I want a garland that hangs in festoons below the top edge of the screen.* Visual reference: [sketch-top-mode.jpeg](sketch-top-mode.jpeg).

- **R3.1** The product will have two placement modes: **Top** (top edge only) and **Full** (all edges). **The MVP implements Top mode only.** Full mode is deferred to feature 003.
- **R3.2** In Top mode, the cable SHALL hang in arcs (festoons) between anchor points located along the top edge.
- **R3.3** There SHALL be an anchor at each end of the screen, with the remaining anchors evenly spaced so that all arcs have the same width.
- **R3.4** Each bulb SHALL hang downward from the cable, tilted according to the cable's slope at its position.
- **R3.5** Each arc SHALL carry several bulbs distributed along the curve. The number of bulbs per arc SHALL be an easily changed parameter; the final value will be decided after seeing the prototype (initial value: 4).
- **R3.6** The number of arcs SHALL adapt to the monitor width, with arcs about **300 logical px** wide and a sag of about **45 px**, inside a strip about **100 px** tall, for the **Large** size (R10). These values SHALL also be adjustable parameters.

## R4 — Animation

*As a user, I want the lights to glow in a calm, alternating pattern.*

- **R4.1** WHILE the animation is running, bulbs SHALL alternate in two groups by their position along the garland (even and odd): one group is lit while the other is dim, then they swap with a **smooth cross-fade**, and so on.
- **R4.2** The garland SHALL never look dark: at any moment one group is lit, or the two groups are cross-fading (one brightening exactly as the other dims).
- **R4.5** The hold time and the cross-fade time SHALL be adjustable parameters (initial values: about 2 s lit, about 1 s cross-fade). All garlands, on every monitor, SHALL alternate in sync.
- **R4.3** Bulbs SHALL be spread across several colors (at least red, green, blue, yellow and warm white), with no two adjacent bulbs sharing a color.
- **R4.4** WHEN the user pauses the animation, the system SHALL keep all bulbs steadily lit.

## R5 — Tray menu

*As a user, I want to control the app from an icon in the system tray / menu bar.*

- **R5.1** The system SHALL show an icon in the system tray (Windows) or menu bar (macOS).
- **R5.2** The menu SHALL include:
  - **Pause Animation / Resume Animation**
  - **Size** submenu: **Small**, **Medium**, **Large**, with the current one checked (R10)
  - **Quit Cozy Lights**
- **R5.3** WHEN the user chooses *Quit*, the app SHALL exit completely.

## R6 — Performance

- **R6.1** The animation SHALL NOT exceed 30 frames per second.
- **R6.2** WHILE the animation is paused, the system SHALL NOT redraw unless the screen size changes.
- **R6.3** With the animation running, average CPU usage SHOULD stay below 3% on a modern machine. *(target; to be measured)*

## R7 — Robustness

- **R7.1** IF a monitor is connected or disconnected, or the resolution, scaling or arrangement of any monitor changes, THEN the system SHOULD add, remove, reposition or resize the affected garlands within 2 s.
- **R7.2** IF a garland window is closed by anything other than the app itself, THEN the system SHALL recreate it, so the app never lingers as a process with no garland. (The tray icon always remains, so the app is never invisible.)

## R8 — Ready for images (design constraint)

- **R8.1** Drawing a bulb SHALL be isolated behind an interface, so that in phase 002 code-drawn bulbs can be replaced with images without touching anything else.

## R9 — Installation and permissions

*As a user, I want to install and use the app without administrator rights and without it touching the system.*

- **R9.1** Installing, running and uninstalling the app SHALL NOT require administrator rights, on either macOS or Windows.
- **R9.2** WHERE the platform is macOS, the app SHALL be distributed as an `.app` inside a `.dmg`, and SHALL work from any user folder (e.g. `~/Applications` or Downloads).
- **R9.3** WHERE the platform is Windows, there SHALL be:
  - a **per-user installer** that installs into the user's folder without requesting elevation (UAC);
  - a **portable executable** (`.exe`) that runs without installing anything.
- **R9.4** The app SHALL NOT request system permissions (Accessibility, Screen Recording, Notifications, etc.) nor connect to the network.
- **R9.5** The app SHALL NOT write outside the user's folders, nor install services, drivers or background tasks. The only file it writes is its settings file in the user's app data folder (R10.4).

**Known limitation:** without code signing, the first launch will show a system warning. On macOS it is Gatekeeper ("cannot verify the developer"), bypassed with right-click → Open. On Windows it is SmartScreen ("Windows protected your PC"), bypassed with "More info" → "Run anyway". Removing these warnings requires paid certificates and is deferred to phase 007.

## R10 — Garland size

*As a user, I want to choose how big the garland is, so it decorates without taking too much of my screen.*

- **R10.1** There SHALL be three garland sizes: **Small**, **Medium** and **Large**.
  - **Large** uses the R3.6 values.
  - **Medium** scales every garland dimension (arc width, sag, strip height, bulb size, cable width) to about **70%** of Large; **Small** to about **50%**.
  - Bulbs per arc (R3.5) does not change with the size, so smaller sizes fit **more arcs** across the same width (on a 1920 px wide monitor: Large 6, Medium 9, Small 13).
- **R10.2** WHEN the user picks a size in the tray *Size* submenu, the system SHALL apply it immediately to the garlands on every monitor.
- **R10.3** On first launch the size SHALL be **Medium**.
- **R10.4** The chosen size SHALL be remembered across restarts. It SHALL be stored in the user's app data folder. IF the settings file is missing, unreadable or invalid, THEN the system SHALL use the default (R10.3) without showing an error.

## Decisions made during review

| Question | Decision |
|----------|----------|
| Arc size | About 300 px wide, 45 px sag, 100 px strip; adjustable (R3.6) |
| Bulbs per arc | Decided after seeing the prototype; starts at 4 and is configurable (R3.5) |
| Full-screen apps | No; in the MVP the garland is only visible on the regular desktop (R2.6) |
| Windows testing | A Windows PC is available; plus admin-free installation (R9) |
| Language | Documentation and UI in English |
| Multiple monitors (rev. 2) | Moved into the MVP: one garland per monitor (was planned for phase 003) |
| Animation (rev. 2) | Even/odd alternating cross-fade instead of random twinkling (other patterns stay in phase 004) |
| Garland size (rev. 2) | Small / Medium / Large from the tray; default Medium; remembered (was: no persistent preferences) |
