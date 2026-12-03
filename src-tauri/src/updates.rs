//! Startup check for a new version on GitHub (002 R2, design §3).

use std::thread;
use std::time::Duration;

use semver::Version;
use serde::Deserialize;
use tauri::AppHandle;
use tauri_plugin_notification::NotificationExt;

use crate::tray;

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

/// Runs the single check of this start in the background (R2.1, R2.5).
pub fn start(app: &AppHandle) {
    let app = app.clone();
    let running = app.package_info().version.to_string();
    thread::spawn(move || match fetch_latest(&running) {
        Ok(release) => {
            if let Some(version) = newer_version(&running, &release.tag_name) {
                let handle = app.clone();
                let url = release.html_url;
                let _ = app.run_on_main_thread(move || announce(&handle, &version, url));
            }
        }
        // Silent: try again at the next start (R2.3).
        Err(e) => eprintln!("cozy-lights: update check failed: {e}"),
    });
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
fn announce(app: &AppHandle, version: &Version, url: String) {
    tray::show_update(app, version, url);
    if let Err(e) = app
        .notification()
        .builder()
        .title("Cozy Lights")
        .body(format!("Cozy Lights {version} is available."))
        .show()
    {
        eprintln!("cozy-lights: could not show the update notification: {e}");
    }
}

#[cfg(test)]
mod tests {
    use super::newer_version;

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
