# Cozy Lights

![Cozy Lights: animated holiday lights along the top of the screen, with falling snow](assets/social-preview.png)

Cozy, animated holiday lights for your desktop. A garland hangs in festoons along the top of the screen while you keep working: clicks pass right through it, it never steals focus and it stays out of your Dock and taskbar.

![Cozy Lights running: bulbs fading in and out along the top of the screen while snowflakes fall](assets/demo.gif)

**[⬇ Download the latest release](https://github.com/pasta0126/Cozy-Lights/releases/latest)** · macOS and Windows · [install help](docs/install-notes.md)

**Windows:** also on the **[Microsoft Store](https://apps.microsoft.com/detail/9P6KQV0ZKVJK)**, with automatic updates and no security warnings.

## Features

- A garland hanging in festoons along the top of **every monitor**, or along all four edges like a frame
- Even and odd bulbs alternate with a smooth cross-fade
- Three sizes: Small, Medium and Large
- Light effects: Alternate, Twinkle, Chase, Waves, Breathe, Breathe & Flash, Fill, Steady, Cycle All and Shuffle
- Color themes, 3 to 6 bulbs per festoon, three speeds and three glow levels
- Bulb styles: Classic, Globe, Star, Bell, or a Mix of all
- Optional snowfall: snowflakes drop from the lights and fade away as they fall
- On top of all windows, or on the desktop only, behind your apps
- Transparent and click-through: it never gets in your way
- Controlled from the menu bar (macOS) / system tray (Windows): pause, effect, size, edges, on top / desktop only, colors, bulb style, bulbs, speed, glow, start at login, update check, about, quit
- Starts at login, and tells you when a new version is out
- Lightweight: at most 30 fps, and nothing is redrawn while the lights hold still or are paused
- No administrator rights and no system permissions needed

**Planned:** ornaments between the lights (on hold), more animation patterns, optional sound.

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
| [specs/002-release-1.0/](specs/002-release-1.0/) | Release 1.0: start at login, update check, releases |
| [specs/003-bulb-styles/](specs/003-bulb-styles/) | Bulb styles and ornaments |
| [specs/004-full-mode/](specs/004-full-mode/) | All four edges |
| [specs/005-effects/](specs/005-effects/) | Light effects (programs) |
| [specs/006-preferences/](specs/006-preferences/) | Colors, bulbs per arc, speed, glow |
| [specs/008-microsoft-store/](specs/008-microsoft-store/) | Microsoft Store package and submission |
| [specs/009-about/](specs/009-about/) | About window |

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

### Release

1. Add a `## [X.Y.Z]` entry to [CHANGELOG.md](CHANGELOG.md) and set the version in `package.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json`.
2. Push a tag `vX.Y.Z` (or `vX.Y.Z-rc.N` for a pre-release). The **Release** workflow builds and publishes it.

```sh
git tag v1.0.0 && git push origin v1.0.0
```

## Installation

On Windows, the easiest way is the **[Microsoft Store](https://apps.microsoft.com/detail/9P6KQV0ZKVJK)**: it installs and updates Cozy Lights without any warnings.

Or download the files from the [latest release](https://github.com/pasta0126/Cozy-Lights/releases/latest):

- **macOS:** `CozyLights-X.Y.Z-macos-universal.dmg` — drag *Cozy Lights* to Applications.
- **Windows:** `CozyLights-X.Y.Z-windows-setup.exe` (per-user installer, no UAC prompt) or `CozyLights-X.Y.Z-windows-portable.exe`.

The builds are not signed with a paid certificate, so Windows SmartScreen and macOS Gatekeeper show a warning the first time. **[Step-by-step help for every warning, start at login, updates and uninstalling](docs/install-notes.md).**

## License

[MIT](LICENSE)
