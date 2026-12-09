# Changelog

All notable changes to Cozy Lights. Versions follow [Semantic Versioning](https://semver.org).

## [1.5.0] - 2026-12-09

- **Microsoft Store:** Cozy Lights is coming to the Microsoft Store for Windows. The Store version updates itself through the Store, tells you when a new version is ready, and starts at sign-in only if you turn **Start at Login** on.
- The installer and portable versions on GitHub work as before.

## [1.4.1] - 2026-12-08

- macOS: with **On Top of Windows**, the lights now stay above other windows after restarting the Mac (and after waking from sleep). Before, you had to switch to *On Desktop Only* and back.

## [1.4.0] - 2026-12-03

- **Snowfall**: a new tray option that makes snowflakes drop from the lights, drifting and spinning gently as they fall and fading away within the top third of the screen. Off by default.
- Ornaments are on hold: the **Ornaments** menu is gone for now while we rethink how they should look. Your choice is kept for when they come back.

## [1.3.1] - 2026-12-03

- Ornaments now always hang on a thread, all at the same length, at every size and number of bulbs.
- **Bulb Style** simplified: Classic, Globe, Star (the pointed, faceted one), Bell and Mix. The Strawberry and the rounded star are gone; if you had picked one, you get the Star or Classic.

## [1.3.0] - 2026-12-03

- **Bulb Style:** Classic, Globe, Strawberry, Star, Faceted Star, Bell, or **Mix** (all of them along the garland). Bulbs are now drawn from images, so Classic looks slightly different from 1.2.
- **Ornaments:** hang ornaments from the top edge, between the festoons: **Classic** (baubles, bells, snowflakes, in the colors of the theme), **Sweets** (candy canes, gingerbread cookies), **Woodland** (mini trees, holly), **Catalan** (one Tió and one caganer, somewhere different every time) or **All**.

## [1.2.0] - 2026-12-03

- **Effects:** like real holiday lights, choose a light program from the menu (**Effect**): Alternate (as before), Twinkle, Chase, Waves, Breathe, Breathe & Flash, Fill and Steady, or let them play one after another with **Cycle All** or **Shuffle**. Switching blends smoothly; **Speed** applies to every effect.
- **About Cozy Lights…** in the menu: version, a few words about the app and links to GitHub, suggestions & bugs and Buy me a coffee.
- Issue templates for suggestions and bug reports on GitHub.

## [1.1.0] - 2026-12-03

- **All Edges:** the garland can now run along all four edges of every monitor, like a frame, with the bulbs pointing inward (menu **Edges → All Edges**).
- **Colors:** Classic, Warm White, Cool White, Red & Green, Blue & White.
- **Bulbs per Arc:** 3, 4, 5 or 6.
- **Speed:** Slow, Normal or Fast alternation; changes blend in smoothly.
- **Glow:** Soft, Normal or Strong halo.
- Every choice is remembered; the defaults look exactly like 1.0.

## [1.0.1] - 2026-12-03

- Install notes: in *On Desktop Only* mode, Windows **Win+D** keeps the lights visible.
- First release that 1.0.0 announces through its update check.

## [1.0.0] - 2026-12-03

First release.

- A garland of lights hanging in festoons along the top of **every monitor**, transparent and click-through: it never takes focus and stays out of the Dock and taskbar.
- Even and odd bulbs alternate with a smooth cross-fade, in sync on all monitors.
- Three sizes: Small, Medium (default) and Large.
- Show the lights on top of all windows (default) or on the desktop only, behind your apps.
- Menu bar / tray menu: Pause/Resume Animation, Size, Show Lights, Start at Login, Check for Updates at Startup, Quit.
- Starts at login (on by default; can be turned off).
- Checks GitHub for a new version at startup and tells you; never installs anything by itself.
- Lightweight: at most 30 fps, and nothing is redrawn while the lights hold still or are paused.
- macOS (Apple Silicon and Intel) and Windows 10/11, no administrator rights needed.
