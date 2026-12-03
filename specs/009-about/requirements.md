# 009 — About window · Requirements

**Status:** Approved (2026-12-03)
**Builds on:** 001, 002, 004, 006. Planned for **1.2.0** (or 1.1.1 if it ships before 005).

## Goal

A small, cute, Christmassy **About** window: what Cozy Lights is, its version, and links to the project and to support the author. Same support links as the author's other app (Moth-Eidol).

---

## R1 — Opening and closing

- **R1.1** The tray menu SHALL include **About Cozy Lights…**, just above *Quit*.
- **R1.2** WHEN chosen, the system SHALL show the About window centered on the primary monitor and bring it to the front. IF it is already open, THEN the system SHALL bring it to the front instead of opening a second one.
- **R1.3** The window SHALL close with its close button, with **Esc**, or by clicking *Close*. Closing it SHALL NOT quit the app or affect the garlands.
- **R1.4** It is the only window of the app that takes focus, and only because the user opened it; the garlands keep every 001 R2 rule. It SHALL NOT add a Dock icon (macOS) or stay in the taskbar after closing (Windows).

## R2 — Content

- **R2.1** The window SHALL show:
  - a small **animated garland** across its top, using the same bulbs, colors and effect as the desktop garlands;
  - the app **icon** and the name **Cozy Lights**;
  - the **version** (e.g. *Version 1.2.0*);
  - a short explanatory text (R2.2);
  - links: **GitHub**, **Suggestions & bugs**, **Buy me a coffee ☕**;
  - a small footer: *MIT License · Made with ♥ in Barcelona*.
- **R2.2** The text SHALL be short, first person, signed by the author's handle. Proposed:
  > *Cozy Lights hangs a little string of holiday lights on your screen while you work. It never gets in your way: clicks go right through it.*
  > *I'm pasta0126, a developer from Barcelona who loves turning ideas into small tools you can click, explore and hopefully enjoy. If these lights make your days a little cozier, you can buy me a coffee ☕*
- **R2.3** The look SHALL be festive and cute: a night-blue background with **gently falling snow**, rounded shapes and warm light colors. It SHALL respect the system's *reduce motion* setting (no snow, garland steadily lit).

## R3 — Links

- **R3.1** Each link SHALL open in the default browser. Only these fixed addresses can be opened:
  - GitHub: `https://github.com/pasta0126/Cozy-Lights`
  - Suggestions & bugs: `https://github.com/pasta0126/Cozy-Lights/issues/new/choose`
  - Buy me a coffee: `https://buymeacoffee.com/pasta0126`
- **R3.2** Opening a link SHALL NOT send any app data. IF the browser cannot be opened, THEN the window SHALL show the address so it can be copied.
- **R3.3** The repository SHALL have GitHub issue templates for a **suggestion** and a **bug report** (asking for the app version and OS), with blank issues disabled and a link to Buy me a coffee, as in Moth-Eidol.

## R4 — Language

- **R4.1** All text in English (00-product principle 6).
