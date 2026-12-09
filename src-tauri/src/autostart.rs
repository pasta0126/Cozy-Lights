//! Start at login (002 R1, design §2).
//!
//! In the Microsoft Store package the registry entry of the autostart plugin
//! does not start the app; the package's startup task is used instead
//! (008 R2, design §3).

use tauri::AppHandle;
use tauri_plugin_autostart::ManagerExt;

use crate::{garlands, package};

/// First run: turn start-at-login on, once (R1.2). Afterwards the user's
/// choice is respected and this does nothing (R1.4).
pub fn init(app: &AppHandle) {
    if cfg!(debug_assertions) {
        return; // never register a development build at login
    }
    if package::is_packaged() {
        return; // Store build: off until the user turns it on (008 R2.3)
    }
    if garlands::settings(app).autostart_initialized || is_translocated() {
        return;
    }
    match app.autolaunch().enable() {
        Ok(()) => garlands::update_settings(app, |s| s.autostart_initialized = true),
        // Leave it pending: try again at the next start.
        Err(e) => eprintln!("cozy-lights: could not enable start at login: {e}"),
    }
}

/// Whether start at login is currently on, as the OS sees it.
pub fn is_enabled(app: &AppHandle) -> bool {
    if package::is_packaged() {
        return package::startup_task_enabled(); // 008 R2.2
    }
    app.autolaunch().is_enabled().unwrap_or(false)
}

/// Turns start at login on or off. Returns the resulting real state.
pub fn set_enabled(app: &AppHandle, on: bool) -> bool {
    if package::is_packaged() {
        return package::set_startup_task(on); // 008 R2.2, R2.4
    }
    let manager = app.autolaunch();
    let result = if on {
        manager.enable()
    } else {
        manager.disable()
    };
    if let Err(e) = result {
        eprintln!("cozy-lights: could not change start at login: {e}");
    }
    // The user made a choice: never apply the first-run default after this.
    garlands::update_settings(app, |s| s.autostart_initialized = true);
    is_enabled(app)
}

/// macOS runs a quarantined app that was not moved out of its download
/// folder from a random read-only path (App Translocation). A login item
/// pointing there would break after a restart, so the first-run setup waits
/// until the app runs from its real location.
fn is_translocated() -> bool {
    cfg!(target_os = "macos")
        && std::env::current_exe()
            .map(|p| p.to_string_lossy().contains("/AppTranslocation/"))
            .unwrap_or(false)
}
