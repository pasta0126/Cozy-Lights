//! Startup check for a new version (002 R2, design §3): on GitHub, or in the
//! Microsoft Store when running from the Store package (008 R3, design §4).

use std::thread;
use std::time::Duration;

use semver::Version;
use serde::Deserialize;
use tauri::AppHandle;
use tauri_plugin_notification::NotificationExt;

use crate::{package, tray};

/// Latest published (non-pre-release, non-draft) release.
const LATEST_URL: &str = "https://api.github.com/repos/pasta0126/Cozy-Lights/releases/latest";
const TIMEOUT: Duration = Duration::from_secs(10);

#[derive(Deserialize)]
struct Release {
    tag_name: String,
    html_url: String,
}

/// Returns the version of `tag` if it is a stable release newer than `running`.
pub fn newer_version(running: &str, tag: &str) -> Option<Version> {
    let running = Version::parse(running.trim_start_matches('v')).ok()?;
    let latest = Version::parse(tag.trim().trim_start_matches('v')).ok()?;
    (latest.pre.is_empty() && latest > running).then_some(latest)
}

/// Returns the Store's `(major, minor, build)` as a version if it is newer
/// than `running`; the package's fourth part is ignored (008 R3.7).
pub fn newer_store_version(running: &str, latest: (u16, u16, u16)) -> Option<Version> {
    let running = Version::parse(running.trim_start_matches('v')).ok()?;
    let latest = Version::new(latest.0.into(), latest.1.into(), latest.2.into());
    (latest > running).then_some(latest)
}

/// Runs the single check of this start in the background (R2.1, R2.5).
pub fn start(app: &AppHandle) {
    let app = app.clone();
    let running = app.package_info().version.to_string();
    if package::is_packaged() {
        thread::spawn(move || check_store(&app, &running)); // 008 R3.1, R3.2
    } else {
        thread::spawn(move || check_github(&app, &running)); // 008 R3.8
    }
}

fn check_github(app: &AppHandle, running: &str) {
    match fetch_latest(running) {
        Ok(release) => {
            if let Some(version) = newer_version(running, &release.tag_name) {
                let label = format!("Download Cozy Lights {version}…");
                announce(app, version, label, release.html_url);
            }
        }
        // Silent: try again at the next start (R2.3).
        Err(e) => eprintln!("cozy-lights: update check failed: {e}"),
    }
}

/// Asks the Microsoft Store through Windows; no HTTP request of ours (008 R3.9).
fn check_store(app: &AppHandle, running: &str) {
    match package::store_latest_version() {
        Ok(Some(latest)) => {
            let Some(family) = package::family_name() else {
                return;
            };
            if let Some(version) = newer_store_version(running, latest) {
                let label = format!("Update Cozy Lights {version} in the Store…");
                let url = format!("ms-windows-store://pdp/?PFN={family}");
                announce(app, version, label, url); // 008 R3.3
            }
        }
        Ok(None) => {}
        // Silent: try again at the next start (008 R3.5).
        Err(e) => eprintln!("cozy-lights: Store update check failed: {e}"),
    }
}

fn fetch_latest(running: &str) -> Result<Release, String> {
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .timeout_global(Some(TIMEOUT))
        .build()
        .into();
    agent
        .get(LATEST_URL)
        .header("User-Agent", &format!("Cozy-Lights/{running}"))
        .header("Accept", "application/vnd.github+json")
        .call()
        .map_err(|e| e.to_string())?
        .body_mut()
        .read_json::<Release>()
        .map_err(|e| e.to_string())
}

/// Tray item + one notification (R2.2). A failing notification is ignored (R2.4).
/// Called from the check's thread; the menu is changed on the main thread.
fn announce(app: &AppHandle, version: Version, label: String, url: String) {
    let handle = app.clone();
    let _ = app.run_on_main_thread(move || tray::show_update(&handle, label, url));
    if let Err(e) = notify(app, &format!("Cozy Lights {version} is available.")) {
        eprintln!("cozy-lights: could not show the update notification: {e}");
    }
}

/// A packaged app's toasts must carry the package's AppUserModelID, or Windows
/// drops them (008 design §5); otherwise the notification plugin is used.
fn notify(app: &AppHandle, text: &str) -> Result<(), String> {
    #[cfg(windows)]
    if let Some(aumid) = package::aumid() {
        return tauri_winrt_notification::Toast::new(&aumid)
            .title("Cozy Lights")
            .text1(text)
            .show()
            .map_err(|e| e.to_string());
    }
    app.notification()
        .builder()
        .title("Cozy Lights")
        .body(text)
        .show()
        .map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::{newer_store_version, newer_version};

    #[test]
    fn store_newer_version() {
        assert_eq!(
            newer_store_version("1.5.0", (1, 5, 1)).unwrap().to_string(),
            "1.5.1"
        );
        assert!(newer_store_version("1.9.0", (1, 10, 0)).is_some());
        assert!(newer_store_version("1.5.0", (2, 0, 0)).is_some());
    }

    #[test]
    fn store_same_or_older() {
        assert!(newer_store_version("1.5.0", (1, 5, 0)).is_none());
        assert!(newer_store_version("1.5.0", (1, 4, 9)).is_none());
        assert!(newer_store_version("bad", (9, 9, 9)).is_none());
    }

    #[test]
    fn newer_stable_release() {
        assert_eq!(
            newer_version("1.0.0", "v1.1.0").unwrap().to_string(),
            "1.1.0"
        );
        assert_eq!(
            newer_version("1.0.0", "1.0.1").unwrap().to_string(),
            "1.0.1"
        );
        assert!(newer_version("1.9.0", "v1.10.0").is_some());
    }

    #[test]
    fn same_or_older() {
        assert!(newer_version("1.0.0", "v1.0.0").is_none());
        assert!(newer_version("1.2.0", "v1.1.9").is_none());
    }

    #[test]
    fn running_pre_release_sees_the_final_release() {
        assert!(newer_version("1.0.0-rc.1", "v1.0.0").is_some());
    }

    #[test]
    fn pre_releases_are_never_announced() {
        assert!(newer_version("1.0.0", "v1.1.0-rc.1").is_none());
    }

    #[test]
    fn malformed_tags_are_ignored() {
        assert!(newer_version("1.0.0", "latest").is_none());
        assert!(newer_version("1.0.0", "").is_none());
        assert!(newer_version("1.0.0", "v2").is_none());
    }
}
