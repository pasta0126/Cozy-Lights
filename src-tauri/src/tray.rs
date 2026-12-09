//! System tray / menu bar icon and menu (001 R5, R10.2; 002 R1.3, R2.2, R2.6).

use std::sync::Mutex;

use tauri::{
    image::Image,
    menu::{CheckMenuItem, IsMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu},
    tray::TrayIconBuilder,
    App, AppHandle, Manager, Wry,
};
use tauri_plugin_opener::OpenerExt;

use crate::settings::{Choice, Settings};
use crate::{autostart, garlands};

const QUIT_ID: &str = "quit";
const PAUSE_ID: &str = "pause";
const AUTOSTART_ID: &str = "autostart";
const CHECK_UPDATES_ID: &str = "check-updates";
const SNOW_ID: &str = "snow";
const UPDATE_ID: &str = "update";
const ABOUT_ID: &str = "about";

const PAUSE_LABEL: &str = "Pause Animation";
const RESUME_LABEL: &str = "Resume Animation";

/// Menu items that change after the menu is built.
struct Tray {
    menu: Menu<Wry>,
    autostart: CheckMenuItem<Wry>,
    /// Release page of the newer version, once one is found.
    update_url: Mutex<Option<String>>,
}

/// Creates the tray icon. On macOS it uses a monochrome template image so it
/// adapts to light and dark menu bars; on Windows it uses the app icon.
pub fn create(app: &App) -> tauri::Result<()> {
    let handle = app.handle();
    let settings = garlands::settings(handle);

    let pause = MenuItem::with_id(app, PAUSE_ID, PAUSE_LABEL, true, None::<&str>)?;

    let mut choices = vec![
        choice_menu(app, "Effect", settings.effect, |app, v| {
            appearance(app, |s| s.effect == v, |s| s.effect = v)
        })?,
        choice_menu(app, "Size", settings.size, |app, v| {
            appearance(app, |s| s.size == v, |s| s.size = v)
        })?,
        choice_menu(app, "Edges", settings.mode, |app, v| {
            appearance(app, |s| s.mode == v, |s| s.mode = v)
        })?,
        choice_menu(app, "Show Lights", settings.layer, |app, v| {
            if garlands::settings(app).layer != v {
                garlands::set_layer(app, v);
            }
        })?,
        choice_menu(app, "Colors", settings.theme, |app, v| {
            appearance(app, |s| s.theme == v, |s| s.theme = v)
        })?,
        choice_menu(app, "Bulb Style", settings.bulb_style, |app, v| {
            appearance(app, |s| s.bulb_style == v, |s| s.bulb_style = v)
        })?,
        choice_menu(app, "Bulbs per Arc", settings.bulbs_per_arc, |app, v| {
            appearance(app, |s| s.bulbs_per_arc == v, |s| s.bulbs_per_arc = v)
        })?,
        choice_menu(app, "Speed", settings.speed, |app, v| {
            appearance(app, |s| s.speed == v, |s| s.speed = v)
        })?,
        choice_menu(app, "Glow", settings.glow, |app, v| {
            appearance(app, |s| s.glow == v, |s| s.glow = v)
        })?,
    ];
    if crate::settings::ORNAMENTS_ENABLED {
        // After Bulb Style, as in 003 design §6.
        let at = choices.len() - 3;
        choices.insert(at, choice_menu(app, "Ornaments", settings.ornaments, garlands::set_ornaments)?);
    }

    let snow_item = CheckMenuItem::with_id(app, SNOW_ID, "Snowfall", true, settings.snow, None::<&str>)?; // 010 R1.1
    let autostart_item = CheckMenuItem::with_id(
        app,
        AUTOSTART_ID,
        "Start at Login",
        true,
        autostart::is_enabled(handle),
        None::<&str>,
    )?;
    let check_updates = CheckMenuItem::with_id(
        app,
        CHECK_UPDATES_ID,
        "Check for Updates at Startup",
        true,
        settings.check_updates,
        None::<&str>,
    )?;

    let about_item = MenuItem::with_id(app, ABOUT_ID, "About Cozy Lights…", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, QUIT_ID, "Quit Cozy Lights", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&pause])?;
    for c in &choices {
        menu.append(&c.submenu)?;
    }
    menu.append_items(&[
        &snow_item,
        &PredefinedMenuItem::separator(app)?,
        &autostart_item,
        &check_updates,
        &PredefinedMenuItem::separator(app)?,
        &about_item,
        &quit,
    ])?;

    app.manage(Tray {
        menu: menu.clone(),
        autostart: autostart_item.clone(),
        update_url: Mutex::new(None),
    });

    let builder = TrayIconBuilder::with_id("main")
        .tooltip("Cozy Lights")
        .menu(&menu)
        .show_menu_on_left_click(true)
        // Reflect changes made in the OS settings (002 R1.4) before the menu shows.
        .on_tray_icon_event(|icon, _event| refresh_autostart(icon.app_handle()))
        .on_menu_event(move |app, event| {
            let id = event.id().as_ref();
            match id {
                QUIT_ID => app.exit(0),              // 001 R5.3
                ABOUT_ID => crate::about::show(app), // 009 R1.1
                PAUSE_ID => {
                    let paused = !app.state::<garlands::State>().paused();
                    let _ = pause.set_text(if paused { RESUME_LABEL } else { PAUSE_LABEL });
                    garlands::set_paused(app, paused);
                }
                AUTOSTART_ID => {
                    let wanted = !autostart::is_enabled(app);
                    let now = autostart::set_enabled(app, wanted);
                    let _ = autostart_item.set_checked(now);
                }
                SNOW_ID => {
                    let on = !garlands::settings(app).snow;
                    garlands::set_appearance(app, |s| s.snow = on);
                    let _ = snow_item.set_checked(on);
                }
                CHECK_UPDATES_ID => {
                    let on = !garlands::settings(app).check_updates;
                    garlands::update_settings(app, |s| s.check_updates = on);
                    let _ = check_updates.set_checked(on);
                }
                UPDATE_ID => {
                    let url = app.state::<Tray>().update_url.lock().unwrap().clone();
                    if let Some(url) = url {
                        if let Err(e) = app.opener().open_url(url, None::<&str>) {
                            eprintln!("cozy-lights: could not open the update page: {e}");
                        }
                    }
                }
                _ => {
                    if let Some(c) = choices.iter().find(|c| id.starts_with(&c.prefix)) {
                        c.select(app, &id[c.prefix.len()..]);
                    }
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

/// Adds the update item ("Download Cozy Lights X.Y.Z…", or "Update Cozy Lights
/// X.Y.Z in the Store…" in the Store build) at the top of the menu
/// (002 R2.2, 008 R3.3). Main thread.
pub fn show_update(app: &AppHandle, label: String, url: String) {
    let tray = app.state::<Tray>();
    let first_time = tray.update_url.lock().unwrap().replace(url).is_none();
    if !first_time {
        return;
    }
    let added = MenuItem::with_id(app, UPDATE_ID, label, true, None::<&str>)
        .and_then(|item| tray.menu.insert(&item, 0))
        .and_then(|()| PredefinedMenuItem::separator(app))
        .and_then(|sep| tray.menu.insert(&sep, 1));
    if let Err(e) = added {
        eprintln!("cozy-lights: could not add the update item: {e}");
    }
}

fn refresh_autostart(app: &AppHandle) {
    if let Some(tray) = app.try_state::<Tray>() {
        let _ = tray.autostart.set_checked(autostart::is_enabled(app));
    }
}

/// A tray submenu of check items for one `Choice` setting (006 design §5).
struct ChoiceMenu {
    submenu: Submenu<Wry>,
    /// Prefix of the item ids: `"<title>:"`.
    prefix: String,
    items: Vec<(&'static str, CheckMenuItem<Wry>)>,
    apply: ApplyFn,
}

/// Applies the picked choice, given its id.
type ApplyFn = Box<dyn Fn(&AppHandle, &str) + Send + Sync>;

impl ChoiceMenu {
    /// Checks exactly the picked item (also when it was already current) and applies it.
    fn select(&self, app: &AppHandle, id: &str) {
        for (item_id, item) in &self.items {
            let _ = item.set_checked(*item_id == id);
        }
        (self.apply)(app, id);
    }
}

fn choice_menu<C: Choice>(
    app: &App,
    title: &str,
    current: C,
    apply: fn(&AppHandle, C),
) -> tauri::Result<ChoiceMenu> {
    let prefix = format!("{title}:");
    let items = C::ALL
        .iter()
        .map(|c| {
            let item_id = format!("{prefix}{}", c.id());
            CheckMenuItem::with_id(app, item_id, c.label(), true, *c == current, None::<&str>)
                .map(|item| (c.id(), item))
        })
        .collect::<tauri::Result<Vec<_>>>()?;
    let refs: Vec<&dyn IsMenuItem<Wry>> = items
        .iter()
        .map(|(_, i)| i as &dyn IsMenuItem<Wry>)
        .collect();
    let submenu = Submenu::with_items(app, title, true, &refs)?;
    // Effect: the two playlist modes go after a separator (005 design §5).
    if let Some(pos) = items.iter().position(|(id, _)| *id == "cycle") {
        submenu.insert(&PredefinedMenuItem::separator(app)?, pos)?;
    }
    Ok(ChoiceMenu {
        submenu,
        prefix,
        items,
        apply: Box::new(move |app, id| {
            if let Some(c) = C::from_id(id) {
                apply(app, c);
            }
        }),
    })
}

/// Applies an appearance change unless it is already current.
fn appearance(
    app: &AppHandle,
    is_current: impl Fn(&Settings) -> bool,
    change: impl FnOnce(&mut Settings),
) {
    if !is_current(&garlands::settings(app)) {
        garlands::set_appearance(app, change);
    }
}
