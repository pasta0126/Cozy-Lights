# 009 — About window · Design

**Status:** Approved (2026-12-03)
**Requirements:** [requirements.md](requirements.md) (approved)

## 1. Window

- Label `about`, page `about.html` (same frontend folder, no bundler), created on demand from Rust (`tray.rs` → `about::show`).
- About 380 × 520 logical px, not resizable, **no native title bar** (`decorations(false)`), `transparent(true)` so the card can have rounded corners and a soft shadow drawn in CSS; draggable by its top area (`data-tauri-drag-region`); a round close button.
- Focusable, **not** click-through, not always-on-top, `skip_taskbar(false)` while open on Windows (so it can be found with Alt+Tab), centered on the primary monitor.
- macOS: the app stays `Accessory` (no Dock icon); to bring the window to the front the app is activated once (`show()` + `set_focus()`).
- Already open → `show()` + `set_focus()` (R1.2). Esc / close button → `window.close()` from JS (`core:window:allow-close`).
- Closing does not quit: the 002 `ExitRequested` guard already ignores window closes without an exit code; the garland watcher only manages `lights-top-*` windows.

## 2. Page (`src/about.html`, `src/about.css`, `src/about.js`)

- **Mini garland:** a 380 × 60 canvas reusing `garland.js`, `bulbs.js` and the 1.0 alternation (or the active effect once 005 exists), with the current theme and glow (read from `window.__COZY__`, injected like for the garlands). Small size.
- **Snow:** ~40 flakes on a canvas behind the card, drifting down slowly at ≤ 30 fps; paused when the window is hidden; off with `prefers-reduced-motion`.
- **Card:** app icon (`icons/128x128.png` copied as `src/assets/icon.png`), title in a rounded display font from the system stack (no web fonts: no network), version from `window.__TAURI__.app.getVersion()`, the text, three pill buttons (GitHub · Suggestions & bugs · Buy me a coffee ☕), footer.
- Palette: night blue `#13203a` → `#243b63`, warm white text, accents from the Classic bulb colors.

## 3. Links (R3.1, R3.2)

- A Rust command `open_link(link: "github" | "issues" | "coffee")` maps the name to a **fixed** URL and opens it with `tauri-plugin-opener`. The page never passes a URL, so nothing else can be opened.
- On error the command returns it; the page shows the address in a small copyable field under the buttons.
- Capability: a new `about` capability for window `about` with `core:default`, `core:window:allow-close`, `core:window:allow-start-dragging`, plus the app command. The garland windows keep `core:default` only.

## 4. Issue templates (R3.3)

`.github/ISSUE_TEMPLATE/`: `suggestion.yml`, `bug_report.yml` (version, OS, monitors, steps; no personal data), `config.yml` (`blank_issues_enabled: false`, contact link to Buy me a coffee). Adapted from Moth-Eidol.

## 5. Verification

Headless capture of `about.html` (dark card, garland, snow) before release; checklist: open/close/Esc/re-open, links, focus returns to the previous app after closing, no Dock icon, reduce motion.
