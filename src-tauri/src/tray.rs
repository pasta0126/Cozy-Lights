//! System tray / menu bar icon and menu (R5, R10.2).

use tauri::{
    image::Image,
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu},
    tray::TrayIconBuilder,
    App, Manager,
};

use crate::garlands;
use crate::settings::Size;

const QUIT_ID: &str = "quit";
const PAUSE_ID: &str = "pause";
const SIZE_PREFIX: &str = "size:";

const PAUSE_LABEL: &str = "Pause Animation";
const RESUME_LABEL: &str = "Resume Animation";

/// Creates the tray icon. On macOS it uses a monochrome template image so it
/// adapts to light and dark menu bars; on Windows it uses the app icon.
pub fn create(app: &App, size: Size) -> tauri::Result<()> {
    let pause = MenuItem::with_id(app, PAUSE_ID, PAUSE_LABEL, true, None::<&str>)?;

    let size_items = Size::ALL
        .iter()
        .map(|s| {
            let id = format!("{SIZE_PREFIX}{}", s.id());
            CheckMenuItem::with_id(app, id, s.label(), true, *s == size, None::<&str>)
        })
        .collect::<tauri::Result<Vec<_>>>()?;
    let size_refs: Vec<&dyn tauri::menu::IsMenuItem<_>> = size_items
        .iter()
        .map(|i| i as &dyn tauri::menu::IsMenuItem<_>)
        .collect();
    let size_menu = Submenu::with_items(app, "Size", true, &size_refs)?;

    let quit = MenuItem::with_id(app, QUIT_ID, "Quit Cozy Lights", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(app, &[&pause, &size_menu, &separator, &quit])?;

    let builder = TrayIconBuilder::with_id("main")
        .tooltip("Cozy Lights")
        .menu(&menu)
        .show_menu_on_left_click(true)
        .on_menu_event(move |app, event| {
            let id = event.id().as_ref();
            if id == QUIT_ID {
                app.exit(0); // R5.3
            } else if id == PAUSE_ID {
                let paused = !app.state::<garlands::State>().paused();
                let _ = pause.set_text(if paused { RESUME_LABEL } else { PAUSE_LABEL });
                garlands::set_paused(app, paused);
            } else if let Some(new) = id.strip_prefix(SIZE_PREFIX).and_then(Size::from_id) {
                // Exactly one size checked, also when the current one is clicked again.
                for (item, s) in size_items.iter().zip(Size::ALL) {
                    let _ = item.set_checked(s == new);
                }
                if new != app.state::<garlands::State>().size() {
                    garlands::set_size(app, new);
                }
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
