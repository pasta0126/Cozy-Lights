//! Cozy Lights — Tauri application entry point.

mod placement;
mod tray;

use tauri::{Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent};

/// Label of the garland window for Top mode.
pub const TOP_WINDOW_LABEL: &str = "lights-top";

/// Builds and runs the Tauri application.
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            // R2.4 (macOS): no Dock icon, no app menu, not listed in Cmd+Tab.
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);

            create_top_window(app.handle())?;
            tray::create(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            // R7.2: never linger as an invisible process without a garland.
            if let WindowEvent::Destroyed = event {
                window.app_handle().exit(0);
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Cozy Lights");
}

/// Creates the transparent, click-through garland window (design §2).
fn create_top_window(app: &tauri::AppHandle) -> tauri::Result<()> {
    let window =
        WebviewWindowBuilder::new(app, TOP_WINDOW_LABEL, WebviewUrl::App("index.html".into()))
            .title("Cozy Lights")
            .transparent(true) // R1.4
            .decorations(false) // R1.4
            .shadow(false) // R1.4
            .resizable(false)
            .always_on_top(true) // R2.3
            .skip_taskbar(true) // R2.4 (Windows)
            .visible_on_all_workspaces(true) // R2.5
            .focused(false) // R2.2
            .focusable(false) // R2.2
            .visible(false) // positioned first, shown afterwards
            .build()?;

    if let Some(p) = placement::compute(app) {
        placement::apply(&window, p)?;
    }
    window.set_ignore_cursor_events(true)?; // R2.1
    window.show()?;
    Ok(())
}
