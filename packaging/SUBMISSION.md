# Microsoft Store — setup and submission

Spec: [specs/008-microsoft-store](../specs/008-microsoft-store/). The Store gets an **MSIX package** (x64) built from the same `cozy-lights.exe` as the GitHub downloads; the Store signs it, so no certificate of ours is needed. Partner Center is the same account that publishes Moth-Eidol.

## One-time setup

### 1. Reserve the name
- [x] Partner Center → Apps and games → **New product** → *MSIX or PWA app* → reserved **Cozy Lights** (2026-12-09). Store ID **9P6KQV0ZKVJK**, <https://apps.microsoft.com/detail/9P6KQV0ZKVJK>, PFN `Pasta0126.CozyLights_jetprxjvyf7cp`.

### 2. Package identity → repository variables
Partner Center → Cozy Lights → Product management → **Product identity**. These values are public (they are inside every package), so they are variables, not secrets.
- [x] GitHub → Settings → Secrets and variables → Actions → **Variables** (set 2026-12-09):
  - `STORE_IDENTITY_NAME` = `Package/Identity/Name`
  - `STORE_PUBLISHER` = `Package/Identity/Publisher` (starts with `CN=`)
  - `STORE_PUBLISHER_DISPLAY_NAME` = `Package/Properties/PublisherDisplayName`
- [ ] For local builds, the same values in `packaging/store-identity.local.json` (git-ignored; template: `store-identity.example.json`).
- [x] Note the **Store ID** (`9…`) and the Store link `https://apps.microsoft.com/detail/<Store ID>` (install notes and README, after the first publication).

### 3. Privacy policy
- [x] GitHub → Settings → Pages → Deploy from a branch → `main`, folder `/docs`.
- [ ] Check that <https://pasta0126.github.io/Cozy-Lights/privacy> opens (source: `docs/privacy.md`).

### 4. Automated submission: the `store` environment
GitHub → Settings → Environments → **New environment** `store`:
- [x] Required reviewers: you (this is the approval before anything reaches the Store). Deployment branches and tags: tags `v*`.
- [x] Variable `MSSTORE_PRODUCT_ID` = the Store ID.
- [ ] Secrets (**pending**; only needed from the second release on; Moth-Eidol's `store` environment has only `MSSTORE_SELLER_ID` set so far), from a Microsoft Entra application associated with the Partner Center account (**Moth-Eidol's can be reused**; it is per account, not per app):
  - `MSSTORE_TENANT_ID`: Partner Center → Settings (gear) → Account settings → User management → Microsoft Entra applications (also Organization profile → Tenants).
  - `MSSTORE_CLIENT_ID`: the application (client) ID there.
  - `MSSTORE_CLIENT_SECRET`: *Add new key* on that application; copy the value at once (shown only once). Or reuse Moth-Eidol's current one.
  - `MSSTORE_SELLER_ID`: Account settings → Legal info → Developer → **Seller ID**.
- The client secret expires (the date is shown with the key). Before it does, add a new key and replace it here **and** in Moth-Eidol; an expired one makes the `store` job fail at sign-in without submitting anything.

### 5. First submission, by hand
The automated path only updates an app that already has a published submission.
1. Push the release tag (e.g. `v1.5.0`). In the Release run, **reject** the `store` job and download the artifact `cozy-lights-windows-msix` (`CozyLights-1.5.0-windows-x64.msix`).
2. Partner Center → Cozy Lights → **Start submission**, using [`store-listing/listing-en-US.md`](store-listing/listing-en-US.md) for every text:
   - **Pricing and availability:** free, all markets, public.
   - **Properties:** category, privacy policy URL, website, support contact.
   - **Age ratings:** the questionnaire answers.
   - **Packages:** upload the `.msix`; device family *Desktop* only.
   - **Store listings → English (United States):** description, "What's new" (`packaging/store-notes.sh 1.5.0`), product features, screenshots in order, 1:1 app tile icon, short description, keywords, copyright.
   - **Submission options → Notes for certification:** the text from the listing file (explains `runFullTrust` and how to open the tray menu).
3. Submit and wait for certification (from hours to a few business days). If it fails, the report says why: fix, tag a patch version and submit again.

## Per release (automated)
1. As always: CHANGELOG entry (at most 1500 characters as plain text — the release fails early otherwise), versions, tag `vX.Y.Z`, push.
2. The Release workflow publishes the GitHub Release, builds the `.msix` (kept in the run's artifacts, never attached to the release) and stops at the **`store`** job.
3. Open the run → **Review deployments** → approve `store`. It uploads the package, sets "What's new in this version" from the CHANGELOG in every listing language and submits it for certification.
4. If it fails, the GitHub Release stays and the run summary says the Store was not updated. A draft submission may remain in Partner Center: finish it by hand (manual fallback below, with the `.msix` from the run) or re-run the job.

Screenshots, description and the rest of the listing are not touched by the workflow; edit them in Partner Center (and in `store-listing/`) when needed.

## Test package and manual fallback
**Test package (sideload, not submittable)**, to check a build on Windows before it reaches the Store:
- From CI: Actions → **Build** → *Run workflow* → check *Also build a TEST Store package*. Download the artifact `cozy-lights-windows-msix-test` (the `.msix` and `CozyLights-test.cer`).
- Or locally on Windows with the Windows SDK: `npm run tauri -- build --no-bundle`, then `pwsh -File packaging\build-msix.ps1` without `store-identity.local.json`.
- Install: as administrator, import `CozyLights-test.cer` into **Local Machine → Trusted People** (double-click it → Install Certificate), then open the `.msix`. Uninstall from Settings → Apps before installing the Store version.
- Check M1–M6 in [`specs/008-microsoft-store/tasks.md`](../specs/008-microsoft-store/tasks.md).
- **Windows App Certification Kit** (in the Windows SDK): *Validate Store App* → pick the installed package → fix what it reports.

**Manual submission** (when the `store` job cannot be used): with `store-identity.local.json` in place, `pwsh -File packaging\build-msix.ps1` builds the unsigned Store package in `artifacts\` (or download it from the release run); Partner Center → Cozy Lights → Start submission (or update the draft) → Packages: replace the package; Store listings: "What's new" from `packaging/store-notes.sh X.Y.Z`; submit.

## Images
`packaging/generate-store-images.py` (Pillow) makes `msix/Assets/*.png` and `store-listing/app-tile-icon-300x300.png` from `src-tauri/icons/icon.png`. Run it again if the icon changes; the outputs are committed.

## Notes from the first submission (2026-12-09)
- After uploading the package, Partner Center asks **why the app needs `runFullTrust`** (Submission options → Restricted capabilities). Answer used: a Win32 app (Tauri) packaged as MSIX; transparent, click-through, always-on-top windows along the screen edges and a tray icon, via standard Win32 window APIs; no file access, no data collection.
- The same upload switches **Properties → Privacy policy** to "Yes, my product uses personal information" and requires the privacy policy URL: <https://pasta0126.github.io/Cozy-Lights/privacy>.
- Partner Center kept only five keywords.
