# 008 — Microsoft Store · Tasks

**Status:** Approved (2026-12-09)
**Design:** [design.md](design.md) (approved)

Tasks marked **(you)** are done by the maintainer in Partner Center, GitHub settings or on a Windows PC; the rest by Claude.

### T1 · `package.rs`
- [x] Windows-only `windows` 0.62 dependency (features `ApplicationModel`, `Services_Store`, `Foundation`) and direct `tauri-winrt-notification`; module with `is_packaged`, `family_name`, `aumid`, startup task and Store version functions, no-ops elsewhere (design §2). `cargo check` for Windows in CI.

**Covers:** R4.4

### T2 · Start at Login in the package
- [x] `autostart.rs` branches on `is_packaged`: no first-run enable, startup task for state and toggle (design §3).

**Covers:** R2.2–R2.5

### T3 · Store update check and notice
- [x] `updates.rs`: source by build, `newer_store_version` + unit tests, `announce` with label and link, package-AUMID toast; `tray::show_update` takes the label (design §4, §5).

**Covers:** R3.1–R3.9

### T4 · Package files
- [x] `packaging/msix/AppxManifest.template.xml`, `generate-store-images.py` and its committed outputs, `build-msix.ps1`, `store-identity.example.json`, `.gitignore` entries (design §6).

**Covers:** R1.1–R1.4, R1.6–R1.8, R2.1

### T5 · CI
- [x] `build.yml` input `msix` and its steps; `release.yml`: `store.txt` + 1500-character check, `build` with `msix: true`, `store` job with the `store` environment and failure summary (design §7). Test the text conversion on every CHANGELOG entry.

**Covers:** R1.1, R1.3–R1.5, R5.1–R5.5

### T6 · Listing, privacy, docs
- [x] `packaging/store-listing/listing-en-US.md` + 300×300 tile, `docs/privacy.md`, `packaging/SUBMISSION.md`, Windows paragraph in `docs/install-notes.md` (design §8).

**Covers:** R4.3, R6.1, R6.3, R6.4, R7.1, R7.2

### T7 · One-time setup **(you)**
- [x] Reserve **Cozy Lights** in Partner Center (fallback "Cozy Lights – Desktop Garland"); give Claude the identity values (Product identity: `Package/Identity/Name`, `Publisher`, `PublisherDisplayName`) and the Store ID.
- [x] Repository variables `STORE_IDENTITY_NAME`, `STORE_PUBLISHER`, `STORE_PUBLISHER_DISPLAY_NAME`.
- [ ] Environment `store` with you as required reviewer *(done, with `MSSTORE_PRODUCT_ID`)*; secrets `MSSTORE_TENANT_ID`, `MSSTORE_CLIENT_ID`, `MSSTORE_CLIENT_SECRET`, `MSSTORE_SELLER_ID` (Moth-Eidol's Entra ID application can be reused) and variable `MSSTORE_PRODUCT_ID`.
- [x] GitHub Pages from `main` `/docs`, so the privacy policy URL works.

All steps are in `packaging/SUBMISSION.md` (T6).

### T8 · Test package on Windows **(you)**
- [ ] Build or download the test package (Actions → Build → Run workflow with *Also build a TEST Store package*, or `build-msix.ps1` without identity), sideload it and run checks M1–M6; run the Windows App Certification Kit on it. Fixes go back to T1–T5.

### T9 · Screenshots
- [x] 4 screenshots at 1920×1080 in `packaging/store-listing/screenshots/`, uploaded with captions (2026-12-09). No Windows PC was at hand, so they are renders of the app's own drawing code in Chrome over a plain night wallpaper; the tray-menu shot was dropped. Replace them with real Windows captures when possible.

**Covers:** R6.2

### T10 · Release 1.5.0
- [x] CHANGELOG, version 1.5.0; tag `v1.5.0` (2026-12-09). The `store` job of this first release is **rejected**: the first submission is made by hand (T11).

### T11 · First Store submission
- [x] Submission 1 filled in Partner Center (pricing, properties, age rating, en-US listing, screenshots, certification notes) and the v1.5.0 `.msix` uploaded; submitted for certification on 2026-12-09, set to publish as soon as it passes. Uploading the package made Partner Center ask for a `runFullTrust` justification (Submission options) and switch Properties to "uses personal information", which requires the privacy policy URL.
- [x] Passed certification and published (checked 2026-12-09); Store link <https://apps.microsoft.com/detail/9P6KQV0ZKVJK> added to the README and install notes.

From the next release on, approving the `store` job is enough (S4).

## Checklist

| # | Check | Req. |
|---|-------|------|
| M1 | Test package installs and starts; garlands, effects, snow, tray and About links work as in the GitHub build | R4.1 |
| M2 | Settings kept after quitting and starting again | R4.2 |
| M3 | Start at Login off at first run; on/off from the tray; change it in Windows Settings → Apps → Startup and the tray follows; starts after signing in again | R2 |
| M4 | No *Download Cozy Lights…* item and no request to GitHub (*Check for Updates at Startup* still shown) | R3.1 |
| M5 | Windows App Certification Kit passes | R1 |
| M6 | GitHub installer and portable of the same version behave as before (autostart, GitHub update check) | R2.5, R3.8 |
| S1 | Release run: GitHub Release without `.msix`; `.msix` in the run artifacts; `store` job waiting for approval | R1.5, R5.2 |
| S2 | Store build installed from the Store, published listing and privacy URL | R6 |
| S3 | On the second Store release, the first one announces it (toast + *Update Cozy Lights X.Y.Z in the Store…* opens the Store page) | R3.3 |
| S4 | Approving the `store` job submits the new version with its "What's new" text | R5.1 |
