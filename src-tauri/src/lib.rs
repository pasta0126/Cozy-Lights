//! Cozy Lights — Tauri application entry point.

mod garlands;
mod placement;
mod settings;
mod tray;

use tauri::{Manager, RunEvent};

/// Builds and runs the Tauri application.
pub fn run() {
    let app = tauri::Builder::default()
        .setup(|app| {
            // R2.4 (macOS): no Dock icon, no app menu, not listed in Cmd+Tab.
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);

            let size = settings::load(app.handle());
            app.manage(garlands::State::new(size));
            garlands::sync(app.handle()); // one garland per monitor (R1.1)
            garlands::start_watcher(app.handle()); // R7.1, R7.2
            tray::create(app, size)?;
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building Cozy Lights");

    app.run(|_app, event| {
        // Closing the last garland window must not end the app: the watcher
        // recreates it (R7.2). Only the tray's Quit exits (with an exit code).
        if let RunEvent::ExitRequested {
            code: None, api, ..
        } = event
        {
            api.prevent_exit();
        }
    });
}
