# Cozy Lights

Cozy, animated holiday lights for your desktop. A garland hangs in festoons along the top of the screen while you keep working: clicks pass right through it, it never steals focus and it stays out of your Dock and taskbar.

> **Status:** early development. The MVP specs are approved; implementation has not started yet.

## Features

**MVP (in progress)**
- Garland hanging in festoons below the top edge of the screen (*Top mode*)
- Smooth, random twinkling in multiple colors
- Transparent and click-through: it never gets in your way
- Controlled from the menu bar (macOS) / system tray (Windows): pause, resume, quit
- Lightweight: capped at 30 fps, and nothing is redrawn while paused
- No administrator rights and no system permissions needed

**Planned**
- Custom bulb styles from images
- *Full mode*: lights along all four edges, on every monitor
- Animation patterns and speed control
- Persistent preferences and launch at login
- Optional sound

## Platforms

| Platform | Status |
|----------|--------|
| macOS (Apple Silicon and Intel) | Supported target |
| Windows 10/11 | Supported target |
| Linux | Not planned for now |

## Tech stack

- [Tauri v2](https://tauri.app) (Rust) for windows, tray and system integration
- Plain HTML + JavaScript with Canvas 2D for rendering; no framework, no bundler

## Development

This project follows **spec-driven development**: every feature is specified in [`specs/`](specs/) (requirements → design → tasks) and approved before any code is written.

| Document | Content |
|----------|---------|
| [specs/README.md](specs/README.md) | Workflow and feature index |
| [specs/00-product.md](specs/00-product.md) | Vision, principles and roadmap |
| [specs/001-mvp-top-mode/](specs/001-mvp-top-mode/) | MVP requirements, design and tasks |

### Prerequisites

- [Rust](https://rustup.rs) (stable)
- [Node.js](https://nodejs.org) 20+
- macOS: Xcode Command Line Tools · Windows: Microsoft C++ Build Tools and WebView2 (preinstalled on Windows 11)

### Run

```sh
npm install
npm run dev      # run in development mode
npm run build    # build installers for the current platform
```

## Installation

Release builds are not available yet. They will not require administrator rights:

- **macOS:** a `.dmg`; drag *Cozy Lights* to any folder, such as `~/Applications`.
- **Windows:** a per-user installer (no UAC prompt) or a portable `.exe`.

Builds are not code-signed yet, so the first launch shows a system warning. On macOS, right-click the app → **Open**. On Windows, click **More info** → **Run anyway**.

## License

[MIT](LICENSE)
