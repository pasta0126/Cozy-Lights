//! System tray / menu bar icon and menu (R5).

use tauri::{
    image::Image,
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    App,
};

const QUIT_ID: &str = "quit";

/// Creates the tray icon. On macOS it uses a monochrome template image so it
/// adapts to light and dark menu bars; on Windows it uses the app icon.
pub fn create(app: &App) -> tauri::Result<()> {
    let quit = MenuItem::with_id(app, QUIT_ID, "Quit Cozy Lights", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&quit])?;

    let builder = TrayIconBuilder::with_id("main")
        .tooltip("Cozy Lights")
        .menu(&menu)
        .show_menu_on_left_click(true)
        .on_menu_event(|app, event| {
            if event.id() == QUIT_ID {
                app.exit(0); // R5.3
            }
        });

    #[cfg(target_os = "macos")]
    let builder = builder.icon_templated(Image::from_bytes(include_bytes!(
        "../icons/tray-template.png"
    ))?);

    #[cfg(not(target_os = "macos"))]
    let builder = match app.default_window_icon() {
        Some(icon) => builder.icon(icon.clone()),
        None => builder.icon(Image::from_bytes(include_bytes!("../icons/32x32.png"))?),
    };

    builder.build(app)?;
    Ok(())
}
