//! Cozy Lights — Tauri application entry point.

mod about;
mod autostart;
mod garlands;
mod package;
mod placement;
mod settings;
mod tray;
mod updates;

use tauri::{Manager, RunEvent};
use tauri_plugin_autostart::MacosLauncher;

/// Builds and runs the Tauri application.
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![about::open_link])
        .setup(|app| {
            // 001 R2.4 (macOS): no Dock icon, no app menu, not listed in Cmd+Tab.
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);

            let settings = settings::load(app.handle());
            app.manage(garlands::State::new(settings));
            garlands::sync(app.handle()); // one garland per monitor (001 R1.1)
            garlands::start_watcher(app.handle()); // 001 R7.1, R7.2
            autostart::init(app.handle()); // 002 R1.2
            tray::create(app)?;
            if settings.check_updates {
                updates::start(app.handle()); // 002 R2
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building Cozy Lights");

    app.run(|_app, event| {
        // Closing the last garland window must not end the app: the watcher
        // recreates it (001 R7.2). Only the tray's Quit exits (with an exit code).
        if let RunEvent::ExitRequested {
            code: None, api, ..
        } = event
        {
            api.prevent_exit();
        }
    });
}
