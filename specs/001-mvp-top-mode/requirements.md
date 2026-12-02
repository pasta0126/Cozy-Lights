# 001 — MVP: Top mode · Requirements

**Status:** Approved (2026-12-02)

## Goal

Validate the technically risky part (a transparent, always-on-top, click-through window on macOS and Windows) with a working garland along the top edge of the primary monitor.

## Scope

**Included:** Top mode (top edge, festoon-shaped garland) on the primary monitor, twinkling, tray menu, placeholder bulbs drawn in code.

**Excluded:** Full mode (all edges), multiple monitors, image-based bulbs (phase 002), configurable patterns, sound, persistent preferences, launch at login, signed installers.

---

## R1 — Display the garland

*As a user, I want to see a garland of lights at the top of my screen to decorate my desktop.*

- **R1.1** WHEN the app starts, the system SHALL display a garland across the full width of the top edge of the primary monitor.
- **R1.2** WHERE the platform is macOS, the garland SHALL appear right below the menu bar.
- **R1.3** WHERE the platform is Windows, the garland SHALL appear flush with the top edge of the screen (or below the taskbar if it is docked at the top).
- **R1.4** Outside the bulbs and the cable, the garland SHALL be fully transparent: no background, frame, shadow or title bar.
- **R1.5** The garland SHALL render crisply on high-density displays (Retina / Windows display scaling).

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
- **R3.6** The number of arcs SHALL adapt to the monitor width, with arcs about **300 logical px** wide and a sag of about **45 px**, inside a strip about **100 px** tall. These values SHALL also be adjustable parameters.

## R4 — Animation

*As a user, I want the lights to twinkle like a real garland.*

- **R4.1** WHILE the animation is running, each bulb SHALL turn on and off randomly and independently, with smooth transitions.
- **R4.2** At least 50% of the bulbs SHALL be lit at all times.
- **R4.3** Bulbs SHALL be spread across several colors (at least red, green, blue, yellow and warm white), with no two adjacent bulbs sharing a color.
- **R4.4** WHEN the user pauses the animation, the system SHALL keep all bulbs steadily lit.

## R5 — Tray menu

*As a user, I want to control the app from an icon in the system tray / menu bar.*

- **R5.1** The system SHALL show an icon in the system tray (Windows) or menu bar (macOS).
- **R5.2** The menu SHALL include:
  - **Pause Animation / Resume Animation**
  - **Quit Cozy Lights**
- **R5.3** WHEN the user chooses *Quit*, the app SHALL exit completely.

## R6 — Performance

- **R6.1** The animation SHALL NOT exceed 30 frames per second.
- **R6.2** WHILE the animation is paused, the system SHALL NOT redraw unless the screen size changes.
- **R6.3** With the animation running, average CPU usage SHOULD stay below 3% on a modern machine. *(target; to be measured)*

## R7 — Robustness

- **R7.1** IF the resolution or scaling of the primary monitor changes, THEN the system SHOULD reposition and resize the garland within 2 s.
- **R7.2** IF the garland window ceases to exist, THEN the app SHALL exit instead of lingering as an invisible process.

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
- **R9.5** The app SHALL NOT write outside the user's folders, nor install services, drivers or background tasks.

**Known limitation:** without code signing, the first launch will show a system warning. On macOS it is Gatekeeper ("cannot verify the developer"), bypassed with right-click → Open. On Windows it is SmartScreen ("Windows protected your PC"), bypassed with "More info" → "Run anyway". Removing these warnings requires paid certificates and is deferred to phase 007.

## Decisions made during review

| Question | Decision |
|----------|----------|
| Arc size | About 300 px wide, 45 px sag, 100 px strip; adjustable (R3.6) |
| Bulbs per arc | Decided after seeing the prototype; starts at 4 and is configurable (R3.5) |
| Full-screen apps | No; in the MVP the garland is only visible on the regular desktop (R2.6) |
| Windows testing | A Windows PC is available; plus admin-free installation (R9) |
| Language | Documentation and UI in English |
