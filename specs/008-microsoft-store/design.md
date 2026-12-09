# 008 — Microsoft Store · Design

**Status:** Approved (2026-12-09)
**Requirements:** [requirements.md](requirements.md) (approved)

## 1. Overview

One Windows executable, two ways to ship it:

```
build-windows (CI) ── cozy-lights.exe ──┬── GitHub: portable .exe, NSIS installer (as today)
                                        └── MSIX: exe + AppxManifest.xml + Assets/  ──► Store
```

The **same `cozy-lights.exe`** goes into the MSIX (R4.4). At startup the app asks Windows whether it runs with a package identity; only then does it switch Start at Login to the package's startup task and the update check to the Store. Everything else (garlands, WebView, settings, tray, About) runs unchanged.

Tauri 2 has no MSIX bundler, so the package is made with `makeappx.exe` from the Windows SDK (preinstalled on GitHub's `windows-latest` runners), as in Moth-Eidol. Tauri 2 links the WebView2 loader statically and embeds the frontend in the exe, so the package needs no other file.

## 2. Runtime: `package.rs` (new module)

All Windows-specific package code lives in one module, with no-op versions on other platforms, so the rest of the code just asks `package::is_packaged()`.

New dependency, Windows only: `windows = "0.62"` (the version Tauri already pulls in, so nothing new is compiled), features `ApplicationModel`, `Services_Store`, `Foundation`. Also a direct `tauri-winrt-notification = "0.8"` (already in the tree, see §5).

| Function | Windows packaged | Elsewhere |
|----------|------------------|-----------|
| `is_packaged() -> bool` | `Package::Current()` succeeds. Computed once, cached in a `OnceLock`. | `false` |
| `family_name() -> Option<String>` | `Package::Current().Id().FamilyName()` | `None` |
| `aumid() -> Option<String>` | `"{family_name}!CozyLights"` (the manifest's `Application Id`) | `None` |
| `startup_task_enabled() -> bool` | `StartupTask::GetAsync("CozyLightsStartup")`, state is `Enabled` or `EnabledByPolicy` | — |
| `set_startup_task(on) -> bool` | on: `RequestEnableAsync()`; off: `Disable()`; returns the resulting state | — |
| `store_latest_version() -> Result<Option<(u16,u16,u16)>, String>` | see §4 | — |

WinRT async calls are waited with `.get()`; only the Store check (§4) runs on a background thread. `StartupTask` calls are quick and run on the main thread, as the tray's autostart calls do today.

## 3. Start at Login (R2)

`autostart.rs` keeps its public functions; each branches on `package::is_packaged()`:

- `init`: packaged → **does nothing** (R2.3: no automatic enable; the manifest declares the task `Enabled="false"`, R2.1). Not packaged → today's first-run enable.
- `is_enabled` / `set_enabled`: packaged → `package::startup_task_enabled` / `set_startup_task`. Not packaged → `tauri-plugin-autostart` as today (R2.5).
- `RequestEnableAsync` shows no dialog for a full-trust desktop app. When the user disabled the task in *Settings → Apps → Startup*, the state is `DisabledByUser` and the request cannot turn it on: the item stays unchecked (R2.4). The tray already refreshes the check mark each time the icon is clicked (`refresh_autostart`), so changes made in Windows show up (R2.2).
- The `tauri-plugin-autostart` plugin stays registered in both builds; it is simply not called when packaged, so no `Run` registry value is written from the package.

## 4. Updates (R3)

`updates::start(app)` picks the source:

- **Not packaged:** GitHub, exactly as today (R3.8).
- **Packaged (R3.1, R3.2):** on a background thread, `StoreContext::GetDefault()` → `GetAppAndOptionalStorePackageUpdatesAsync()`; among the returned updates, take the highest `Package().Id().Version()` (`Major.Minor.Build`; Revision ignored, R3.7). This goes through Windows and the Store; the app makes no HTTP request itself (R3.9). Any error, an empty list or a missing version → `Ok(None)`/`Err`, logged to stderr only (R3.5).
- A pure function `newer_store_version(running: &str, latest: (u16,u16,u16)) -> Option<Version>` decides, next to `newer_version`, with unit tests (equal, older, newer, `1.9.0` vs `1.10.0`).
- The check runs once per start, only when `settings.check_updates` is on (R3.2, R3.6): `lib.rs` already gates `updates::start` on it, so the tray item keeps its meaning in both builds.

**Announce (R3.3):** `announce` takes a label and a link instead of building them:

| | Label | Link opened |
|-|-------|-------------|
| GitHub | `Download Cozy Lights X.Y.Z…` | release page (today) |
| Store | `Update Cozy Lights X.Y.Z in the Store…` | `ms-windows-store://pdp/?PFN=<family_name>` |

`tray::show_update(app, label, url)` takes the label as given. The item click keeps using `opener().open_url`; the Rust side of the opener plugin has no scheme scope, and it opens `ms-windows-store:` like any URL. An error opening it is logged and nothing else happens (R3.5). The family name comes from the running package, so no Store ID is kept in the code (as Moth-Eidol D6).

`StoreContext` needs a window handle only for purchase or install UI, not for this query (Moth-Eidol confirmed it on its Store install).

## 5. Notification inside the package

`tauri-plugin-notification` on Windows shows toasts under the AppUserModelID `com.cozylights.app`. A packaged app's toasts must use its **package** AUMID; with another one Windows drops them. So:

- `updates::notify(app, text)`: packaged → `tauri_winrt_notification::Toast::new(&package::aumid())` with the same title and text; otherwise → the plugin as today.
- If the toast fails, the menu item alone is enough (002 R2.4 still applies).

## 6. Package: `packaging/`

```
packaging/
  msix/
    AppxManifest.template.xml   @IDENTITY_NAME@ @PUBLISHER@ @PUBLISHER_DISPLAY_NAME@ @VERSION@
    Assets/                     generated logos (committed)
  build-msix.ps1                stages and packs; test package without identity
  generate-store-images.py      makes Assets/ and the 300×300 tile from src-tauri/icons/icon.png
  store-identity.example.json   template; store-identity.local.json is git-ignored
  store-listing/
    listing-en-US.md            R6.1
    app-tile-icon-300x300.png
    screenshots/                R6.2 (01-…png, in order)
  SUBMISSION.md                 R7.1
```

**Manifest** (based on Moth-Eidol's):

- `Identity Name/Publisher/Version` from the placeholders; `ProcessorArchitecture="x64"`.
- `TargetDeviceFamily Windows.Desktop MinVersion="10.0.17763.0" MaxVersionTested="10.0.26100.0"` (R1.8).
- `Application Id="CozyLights" Executable="cozy-lights.exe" EntryPoint="Windows.FullTrustApplication"`; `DisplayName="Cozy Lights"`; description "Cozy animated holiday lights for your desktop."; `BackgroundColor="transparent"` (the icons have a transparent background).
- `uap5:StartupTask TaskId="CozyLightsStartup" Enabled="false" DisplayName="Cozy Lights"` (R2.1).
- Capabilities: `rescap:runFullTrust` only (R1.6).

**Images (R1.7):** `generate-store-images.py` (Pillow, dev-time only, as `tools/prepare-artwork.py`) redraws every logo from `icon.png` at its size (StoreLogo, 44, 71, 150, 310, `Wide310x150Logo.png`, `SplashScreen.png` 620×300) and the 300×300 Store tile. No `targetsize`/`altform-unplated` variants: without a resource index (`makepri`) Windows would ignore them; the transparent plated logo is used instead.

**`build-msix.ps1`** (Moth-Eidol's `publish-msix.ps1` without the dotnet part):

1. Inputs: `-Exe` (default `src-tauri/target/release/cozy-lights.exe`, already built by the job), `-IdentityFile` (default `packaging/store-identity.local.json`), output folder `artifacts/`.
2. Version from `src-tauri/tauri.conf.json`; must be `X.Y.Z`, becomes `X.Y.Z.0` (R1.2).
3. Stage exe + `Assets/` + filled manifest; `makeappx pack /d stage /p CozyLights-X.Y.Z-windows-x64.msix /o` (R1.1).
4. No identity file → test identity `CozyLights.Test` / `CN=CozyLightsTest`, sign with a new self-signed certificate (`signtool`), name `…-test.msix`, print how to sideload it (R1.4).

`.gitignore`: add `packaging/store-identity.local.json`, `artifacts/` and `*.msix`.

## 7. CI

**`build.yml`** gets a `workflow_call` input `msix` (boolean, default `false`). In `build-windows`, only when `inputs.msix` is true:

1. Write `packaging/store-identity.local.json` from the repository variables `STORE_IDENTITY_NAME`, `STORE_PUBLISHER`, `STORE_PUBLISHER_DISPLAY_NAME`; fail naming the missing ones (R1.3, R1.4).
2. `pwsh packaging/build-msix.ps1` on the exe already built for the portable asset (same binary, R4.4).
3. Upload artifact `cozy-lights-windows-msix` (R1.5).

Pushes to `main` and pull requests keep building without the MSIX, so they need no Store variables. A manual run of **Build** has a `msix_test` input that builds the self-signed **test** package (and its `.cer`) for sideloading, so the maintainer needs no Windows SDK for T8.

**`release.yml`:**

- `check` job, after extracting `notes/release.md`: also writes `notes/store.txt`, the same entry as plain text (Markdown removed: `**`, backticks, links → their text; `- ` bullets → `• `), and fails if it is over **1500 characters** (R5.3). It runs before any build. The conversion is `packaging/store-notes.sh X.Y.Z` (also used for manual submissions); every entry so far is below 900 characters.
- `build` calls `build.yml` with `msix: true`.
- `publish` (GitHub Release) is unchanged; the `.msix` is not copied to `out/` (R1.5).
- New job **`store`**, `needs: [check, publish]`, only for final tags (`prerelease == 'false'`), `runs-on: windows-latest`, `environment: store` (R5.2). Its steps are Moth-Eidol's: check the five Store values, install the `msstore` CLI (`microsoft/microsoft-store-apppublisher`), sign in, `msstore publish --noCommit` with the MSIX, set `ReleaseNotes` in every listing language from `store.txt`, `msstore submission publish`, and on failure write to the run summary that the Store was not updated and how to finish by hand (R5.4).

The `store` environment, with the maintainer as required reviewer, makes the job wait for approval in the run page. If it is rejected or left until GitHub expires it (30 days), the Store is not touched and the GitHub Release stays. Secrets and variables of the environment (R5.5): `MSSTORE_TENANT_ID`, `MSSTORE_CLIENT_ID`, `MSSTORE_CLIENT_SECRET`, `MSSTORE_SELLER_ID` (secrets; the first three can be Moth-Eidol's Entra ID application) and `MSSTORE_PRODUCT_ID` (variable: Cozy Lights' Store ID).

## 8. Listing, privacy and docs

- `packaging/store-listing/listing-en-US.md` (R6.1): description and short description from the README tone; product features (effects, sizes, edges, colors, bulb styles, snowfall, click-through, multi-monitor, tray-only); keywords (`christmas lights`, `holiday`, `desktop decoration`, `garland`, `snow`, `festive`); copyright `© 2026 Pasta0126`; age rating answers (no user content, no communication, no purchases, no ads → expected *3+ / Everyone*); free, *Personalization*, all markets (R6.4; set to *Entertainment* in Partner Center: *Personalization* requires an asset subcategory); notes for certification explaining `runFullTrust` (transparent always-on-top click-through windows over every monitor and a tray icon need the desktop model).
- Screenshots (R6.2): taken by the maintainer on Windows at 1920×1080 with a plain wallpaper: top garland; all edges; another color theme and bulb style; snowfall; tray menu open. Optional caption each.
- `docs/privacy.md` (R6.3), with Jekyll front matter so GitHub Pages serves it at `https://pasta0126.github.io/Cozy-Lights/privacy`: no data collected or sent; GitHub builds ask GitHub's public API for the latest version (can be turned off); Store build asks the Store through Windows; About links only open the browser; settings stay in the user profile; how to delete them.
- `packaging/SUBMISSION.md` (R7.1): Moth-Eidol's file adapted — one-time steps (reserve name, identity variables, Pages, first submission by hand with every Partner Center section, `store` environment and secrets with where each value comes from, secret expiry), per-release path (tag → approve the `store` job), manual fallback (`build-msix.ps1`, test package and sideload, Windows App Certification Kit, upload).
- `docs/install-notes.md` (R4.3, R7.2): a Windows paragraph: the Store is the recommended way (link added once the Store ID exists), it may get a new version a few days after GitHub, and keep only one of the two installs.
- `README.md`: the Store link next to the downloads, once published.

## 9. Tests

- Rust unit tests: `newer_store_version`; the Markdown-to-text conversion is shell in CI, tested by running it on every CHANGELOG entry in the `check` job of a test tag (task).
- Existing Rust and JS tests must still pass; non-Windows builds compile the no-op `package.rs`.
- Manual on Windows (maintainer): sideload the test package — garlands, tray, About links, settings kept, Start at Login on/off (also from Windows Settings), no request to GitHub, update toast shown under the package; then the Windows App Certification Kit. The Store check can only be seen working on the **second** Store release (the first install has nothing newer to find), as in Moth-Eidol.

## 10. Risks

1. **Toast AUMID (§5):** if the package AUMID toast still does not show, the menu item remains; verified with the test package.
2. **Settings and WebView2 data inside the package:** writes to `%APPDATA%`/`%LOCALAPPDATA%` are redirected to the package's private folder. Expected to work unchanged (R4.2); verified with the test package.
3. **Certification:** the transparent click-through top-most windows could be questioned; the certification notes explain them (§8). Moth-Eidol passed with `runFullTrust`.
4. **Store check unverifiable until the second release** (§9); the pure comparison is unit-tested and the adapter is small.
5. **`makeappx` path on the runner:** found as in Moth-Eidol's `Find-SdkTool`; the script fails with a clear message if missing.
6. **Two installs on one PC** (R4.3) start two sets of lights at login if both have Start at Login on; documented, not prevented.
