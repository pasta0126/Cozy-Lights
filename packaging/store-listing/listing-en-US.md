# Store listing — English (United States)

Copy each block into the matching Partner Center field (spec 008, R6).

## Product name
`Cozy Lights` (fallback if taken: `Cozy Lights – Desktop Garland`)

## Description
```
Cozy Lights hangs a string of animated holiday lights on your screen while you work.

A garland hangs in festoons along the top of every monitor, or runs along all four edges like a frame. Clicks pass right through it: it never steals focus, never covers a button you need and stays out of the taskbar. Everything is controlled from a small icon in the system tray.

LIGHT PROGRAMS
Like real holiday lights, pick a program: Alternate, Twinkle, Chase, Waves, Breathe, Breathe & Flash, Fill or Steady, or let them play one after another with Cycle All or Shuffle. Changes blend in smoothly.

MAKE IT YOURS
Choose the size, the colors (Classic, Warm White, Cool White, Red & Green, Blue & White), the bulb style (Classic, Globe, Star, Bell or a Mix), 3 to 6 bulbs per festoon, the speed and the glow. Turn on Snowfall and snowflakes drop gently from the lights.

ON TOP OR ON THE DESKTOP
Keep the lights on top of all windows, or show them only on the bare desktop, behind your apps.

LIGHT AND PRIVATE
At most 30 frames per second, and nothing is redrawn while the lights hold still or are paused. No accounts, no ads, no telemetry: your settings stay on your PC. Free and open source.
```

## Short description
```
Animated holiday lights for your desktop: a click-through garland along the edges of every monitor, with light programs, colors, bulb styles and gentle snowfall.
```

## What's new in this version
Do not write it by hand: it comes from `CHANGELOG.md`. The release workflow sets it on every submission; for a manual one run
`packaging/store-notes.sh X.Y.Z` and paste the output. The first submission (1.5.0) can use it too.

## Product features (one per line)
- Garland of animated lights along the top of every monitor, or along all four edges
- Click-through and transparent: never steals focus or gets in your way
- 10 light programs, including Twinkle, Chase, Waves, Cycle All and Shuffle
- 5 color themes and 5 bulb styles
- 3 sizes, 3 to 6 bulbs per festoon, 3 speeds, 3 glow levels
- Optional snowfall from the lights
- On top of all windows, or on the desktop only
- Everything from the system tray; every choice is remembered
- Optional start at sign-in
- Lightweight: at most 30 fps, idle when still
- No accounts, no ads, no telemetry

## Screenshots (Desktop), in this order
PNG, 1920x1080. Caption after the dash (optional, 200 characters at most).
Rendered from the app's own drawing code (`src/`) in Chrome over a plain night wallpaper (no Windows UI), since no Windows PC was at hand; replace them with real Windows captures when possible.
1. `screenshots/01-top.png` — A garland of holiday lights along the top of your screen.
2. `screenshots/02-all-edges.png` — Or along all four edges, like a frame.
3. `screenshots/03-styles.png` — Pick the colors and the bulb style.
4. `screenshots/04-snow.png` — Gentle snowfall from the lights.

## Store display images
- 1:1 App tile icon (300x300): `app-tile-icon-300x300.png`
- Leave everything else empty.

## Keywords
`christmas lights`, `desktop decoration`, `garland`, `christmas`, `snow` (Partner Center dropped `holiday lights` and `festive` without saying why; five are enough)

## Copyright and trademark info
`© 2026 pasta0126`

## Properties
- Category: **Entertainment**, no secondary category. (*Personalization* only offers asset subcategories — Fonts, Themes, Wallpaper… — that do not fit an app.)
- Personal information: **No, my product doesn't use any personal information**.
- Privacy policy URL: <https://pasta0126.github.io/Cozy-Lights/privacy>
- Website: <https://github.com/pasta0126/Cozy-Lights>
- Support contact info: <https://github.com/pasta0126/Cozy-Lights/issues>
- System requirements: none beyond Windows 10 version 1809 or later.

## Pricing and availability
Free (base price 0, currency EUR – Spain), all markets, public audience, discoverable, release as soon as possible, no trial, no in-app purchases.

## Age rating questionnaire
IARC questionnaire, type **All Other App Types**. Answer **No** to every question: no user-generated content or sharing, no communication between users, no location sharing, no purchases of digital goods, no ads, no violence, language, drugs, gambling or sexual content. Result: **IARC 3+, PEGI 3, ESRB Everyone, USK Everyone**.

## Notes for certification
Partner Center → Cozy Lights → Supplemental info → **Additional Testing Information**.
```
Cozy Lights is a desktop decoration: it shows transparent, click-through, always-on-top windows along the edges of every monitor with animated holiday lights, and is controlled from a system tray icon (there is no main window; right- or left-click the tray icon to open the menu). runFullTrust is needed for these desktop windows and the tray icon. The app collects no data; its only network use is the Microsoft Store update check through Windows. Start at Login is off until the user turns it on from the tray menu.
```
