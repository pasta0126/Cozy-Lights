# 009 — About window · Tasks

**Status:** Approved (2026-12-03)

### T1 · Page
- [x] `about.html` / `about.css` / `about.js`: card, mini garland, snow, version, links, reduce motion.

### T2 · Window and links
- [x] `about.rs`: create/show/focus; `open_link` command with fixed URLs; `about` capability; tray item **About Cozy Lights…**.

### T3 · Repository
- [x] Issue templates (suggestion, bug report, config).

### T4 · Release
- [x] Headless capture; publish directly (no RCs).

## Checklist

| # | Check | Req. |
|---|-------|------|
| A1 | Tray → About opens one window, centered, in front; choosing it again focuses it | R1.1, R1.2 |
| A2 | Close button, Esc and Close close it; the garlands and the app keep running | R1.3 |
| A3 | Version shown matches the release | R2.1 |
| A4 | GitHub, Suggestions & bugs and Buy me a coffee open in the browser | R3.1 |
| A5 | macOS: no Dock icon; Windows: not in the taskbar after closing | R1.4 |
| A6 | With "reduce motion" on, no snow and a steady garland | R2.3 |
