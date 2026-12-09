# 008 — Microsoft Store · Requirements

**Status:** Approved (2026-12-09)
**Roadmap:** phase 008 (code signing and app stores), Windows part only. macOS App Store and paid code signing stay out.
**Reference:** the same Partner Center account already publishes **Moth-Eidol** (repository `pasta0126/Moth-Eidol`) as an MSIX. This spec follows what worked there: `packaging/` (manifest template, MSIX script, store identity), `packaging/SUBMISSION.md`, the `store` job of its `release.yml` (`msstore` CLI with an approval step) and `docs/privacy.md` on GitHub Pages.

## Goal

Make Cozy Lights installable from the **Microsoft Store** on Windows 10/11, so Windows users get it without SmartScreen or antivirus warnings, with updates handled by the Store. The GitHub downloads (installer and portable) keep working as today.

## Why MSIX

The Store accepts two kinds of desktop app:

- **MSIX package:** the Store signs it with its own certificate. No paid certificate needed. Installs, updates and uninstalls are handled by Windows.
- **Win32 installer (.exe/.msi) linked from the Store:** the installer must be signed with a paid certificate from a trusted authority, and updates stay on our side.

Cozy Lights has no paid certificate (`docs/install-notes.md`), so this spec uses **MSIX**, as Moth-Eidol does.

## Scope

**Included:** an MSIX package built in CI for each release; a Store build that behaves correctly inside a package (start at login, updates, settings); submission to the Store from the release workflow after the maintainer's approval; the Store listing (texts, screenshots, logos, privacy policy, age rating); the one-time setup and the manual fallback, written down.
**Excluded:** Mac App Store; signing the GitHub `.exe`/`.dmg`; ARM64 package (may come later); paid version or in-app purchases; listing languages other than English.

---

## R1 — A Store package for every release

- **R1.1** WHEN a release tag `vX.Y.Z` is pushed, the system SHALL build an MSIX package (x64) of the same version as part of the release workflow, alongside the existing assets, named `CozyLights-X.Y.Z-windows-x64.msix`.
- **R1.2** The package version SHALL be `X.Y.Z.0` (MSIX requires four parts; the Store reserves the last one).
- **R1.3** The package identity (identity name, publisher, publisher display name) SHALL be the values Partner Center assigns to the reserved name. They SHALL be kept as **repository variables** (not secrets: they are visible in the published package) and, for local builds, in a git-ignored `packaging/store-identity.local.json` with a committed `store-identity.example.json` template.
- **R1.4** IF the identity values are missing, THEN the build SHALL fail with a message naming them (in CI), or build only a **test package** signed with a local test certificate that states it cannot be submitted (local build).
- **R1.5** The package SHALL be kept as an artifact of the workflow run and SHALL NOT be attached to the GitHub Release: it only installs through the Store.
- **R1.6** The package SHALL declare the `runFullTrust` capability (needed by every packaged desktop app) and no other capability.
- **R1.7** The package SHALL include the logo images Windows and the Store need (StoreLogo, 44×44, 71×71, 150×150, 310×310, 310×150, splash screen) and the 300×300 Store tile icon, generated from the existing app icon by a committed script; the outputs are committed, so builds do not run it.
- **R1.8** The minimum Windows version SHALL be Windows 10 version 1809 (build 17763). The app relies on the WebView2 runtime already present (built into Windows 11 and updated Windows 10); IF it is missing, THEN the app fails as the portable build does today (documented, not fixed here).

## R2 — Start at Login inside the package

Inside an MSIX package, the usual registry "Run" entry does not start the app at login. Packaged apps use a **startup task** declared in the package.

- **R2.1** The package SHALL declare a startup task for Cozy Lights, **disabled** by default (Store policy: no automatic start without the user's consent).
- **R2.2** WHILE running from the Store package, the tray item **Start at Login** SHALL turn the startup task on and off, and show its real state, also after the user changes it in Windows (Settings → Apps → Startup).
- **R2.3** WHILE running from the Store package, the app SHALL NOT turn Start at Login on by itself on first run; it stays off until the user checks it. (The GitHub builds keep turning it on at first run, 002.)
- **R2.4** IF Windows refuses to enable the task (disabled by the user in Settings or by policy), THEN the item SHALL stay unchecked and the app SHALL keep working.
- **R2.5** Outside the package (GitHub installer, portable, macOS) Start at Login SHALL behave exactly as today.

## R3 — Updates come from the Store

The Store installs updates itself (automatic by default), but the user may have turned that off, and a running app keeps the old version until restarted. As in Moth-Eidol 1.12.0, the Store build asks the Store, not GitHub, whether a newer version is published, and reuses the update notice the GitHub builds already have (002).

- **R3.1** WHILE running from the Store package, the app SHALL NOT check GitHub for new versions.
- **R3.2** WHILE running from the Store package and *Check for Updates at Startup* is on, the app SHALL ask the Microsoft Store once per start, in the background and without delaying the garlands, whether a version newer than the running one is published. It SHALL NOT repeat the check while it keeps running.
- **R3.3** WHEN a newer version is found, the app SHALL announce it as the GitHub builds do: one Windows notification, and an item at the top of the menu, **Update Cozy Lights X.Y.Z in the Store…**, which opens the app's page in the Microsoft Store. The item SHALL stay until the app restarts.
- **R3.4** The app SHALL NOT download or install the update itself; updating is done by the Store or by the user there.
- **R3.5** IF the check cannot complete (no network, Store unavailable, an error or no version number), THEN the app SHALL show nothing and try again at the next start. IF the Store page cannot be opened, THEN nothing fails.
- **R3.6** *Check for Updates at Startup* SHALL keep its current default (on) and be remembered; in the Store build it controls the Store check.
- **R3.7** Versions SHALL be compared on `X.Y.Z` only (the Store's fourth part is always 0).
- **R3.8** Outside the package, the GitHub update check SHALL behave exactly as today.
- **R3.9** The Store build makes no network requests of its own: the version check goes through Windows and the Microsoft Store.

## R4 — Everything else behaves the same

- **R4.1** Garlands, effects, snowfall, tray menu, About window (with its GitHub, Suggestions & bugs and Buy me a coffee links) and every setting SHALL work as in the GitHub build of the same version.
- **R4.2** Settings SHALL be kept between runs and Store updates. They are not shared with a GitHub install on the same PC (Windows keeps a packaged app's files apart); this is accepted.
- **R4.3** IF the GitHub build and the Store build are both installed, THEN they are two separate apps; the install notes SHALL tell users to keep only one, so they do not get two sets of lights.
- **R4.4** The app SHALL know whether it runs from the package at runtime (one executable for both builds, no separate Store compile), so the GitHub portable and installer are unaffected.

## R5 — Submission from the release workflow

- **R5.1** The release workflow SHALL be able to submit the package to the Store: upload it as a new submission, set "What's new in this version" from the `CHANGELOG.md` entry of that version, and submit it for certification.
- **R5.2** The submission SHALL start only after the maintainer **approves** it in the workflow run (a protected GitHub environment `store` with the maintainer as required reviewer). Rejecting or ignoring it leaves the GitHub Release published and the Store untouched.
- **R5.3** IF the CHANGELOG entry is longer than the Store allows (1500 characters), THEN the release SHALL fail before building, with a clear message.
- **R5.4** IF the submission fails, THEN the GitHub Release SHALL stay published and the run summary SHALL say the Store was not updated and how to finish by hand.
- **R5.5** The Store credentials (Entra ID application associated with the Partner Center account, seller ID, product ID) SHALL be secrets/variables of the `store` environment, never in the repository. Reusing Moth-Eidol's Entra ID application is allowed.

## R6 — Store listing and privacy

- **R6.1** The repository SHALL hold the listing in `packaging/store-listing/listing-en-US.md` (English): description, short description, product features, keywords, copyright, screenshot order and captions, and the age rating answers, each ready to paste into Partner Center.
- **R6.2** The listing SHALL include at least 4 screenshots (1920×1080, PNG) taken from the real app on Windows, in `packaging/store-listing/screenshots/`.
- **R6.3** A **privacy policy** SHALL be published at a public URL (GitHub Pages from `docs/privacy.md`) stating that the app collects and sends no data; the update checks (GitHub builds: GitHub; Store build: the Microsoft Store through Windows) and the About links are described.
- **R6.4** The listing SHALL be free, category *Personalization* (fallback *Entertainment*), available in all markets, name **Cozy Lights** (fallback "Cozy Lights – Desktop Garland" if taken).

## R7 — The steps are written down

- **R7.1** `packaging/SUBMISSION.md` SHALL list: the one-time steps (reserve the name, identity values as repository variables, `store` environment and its secrets with where each comes from, privacy policy URL, first submission by hand with pricing, properties, age rating, listing and certification notes explaining `runFullTrust`); the per-release automated path; and the manual fallback (build the package locally, test package and sideload, Windows App Certification Kit, upload in Partner Center).
- **R7.2** The install notes SHALL mention the Store as the recommended way on Windows once it is published, and that the Store version may arrive later than the GitHub one (certification takes from hours to a few days).
