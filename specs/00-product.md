# 00 — Product: Cozy Lights

**Status:** Approved

## Vision

A lightweight desktop app that decorates the screen with a garland of animated holiday lights placed along the edges of the desktop, without ever getting in the way of normal computer use. Inspired by the desktop decoration programs of the 90s/2000s, with its own name and artwork.

## Name

**Cozy Lights**. Repository: https://github.com/pasta0126/Cozy-Lights

## Platforms

| Platform | Status |
|----------|--------|
| macOS (Apple Silicon and Intel) | Target |
| Windows 10/11 | Target |
| Linux | Out of scope for now (X11 is viable; Wayland/GNOME does not allow overlays) |

## Placement modes

- **Top:** a garland hanging in festoons below the top edge of the screen (see `001-mvp-top-mode/sketch-top-mode.jpeg`).
- **Full:** a garland along all four edges of the screen.

## Principles (apply to every feature)

1. **Never get in the way.** Clicks pass through the lights; the app never steals focus and never appears as a regular window.
2. **Lightweight.** Minimal CPU/GPU usage: the app stays on for hours.
3. **Swappable artwork.** Bulb appearance comes from images supplied by the user; the code does not depend on a specific style.
4. **Original.** Own name, artwork and sounds; no branding or assets copied from any existing product.
5. **Tray-driven.** All interaction happens through an icon in the system tray (Windows) / menu bar (macOS).
6. **English.** Documentation, code and user interface are in English.

## Stack (decided)

- **Tauri v2** (stable): Rust for windows, tray and system integration; a WebView for drawing.
- **Frontend:** plain HTML + JavaScript, no framework or bundler, drawing with Canvas 2D.

## Roadmap (tentative)

Renumbered on 2026-12-03 when 002 became the 1.0 release. Spec 001 uses the old numbers: its "phase 002" (images) is now 003, "phase 003" is 004, "phase 004" is 005, and "phase 007" (signing) is 008.

| Phase | Content |
|-------|---------|
| 001   | MVP: Top mode (top-edge festoons) on every monitor, three sizes, even/odd alternating animation, tray menu |
| 002   | Release 1.0: start at login, update check against GitHub, release workflow, install help |
| 003   | Bulb styles and ornaments, drawn from images |
| 004   | Full mode (all edges) |
| 005   | More animation patterns (e.g. random twinkle, chase) and speed |
| 006   | Other persistent preferences |
| 007   | Sound |
| 008   | Code signing and app stores |
| 009   | About window (version, links, support) |
| 010   | Snowfall from the lights |
| 011   | Fix: lights keep their placement after login (1.4.1) |