//! One garland window per monitor, kept in sync by a watcher (design §2, R1.1, R7.1, R7.2).

use std::collections::HashMap;
use std::sync::Mutex;
use std::thread;
use std::time::Duration;

use tauri::{
    AppHandle, Emitter, Manager, Monitor, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
};

use crate::placement::{self, Placement};
use crate::settings::{self, Layer, Settings};

/// How often the watcher checks the monitors (R7.1: changes applied within 2 s).
const POLL_INTERVAL: Duration = Duration::from_secs(1);

/// A monitor's identity: its name plus its physical position. Two identical
/// monitors may share a name, but not a position.
type MonitorKey = (String, i32, i32);

/// Shared app state.
pub struct State {
    inner: Mutex<Inner>,
}

struct Inner {
    settings: Settings,
    paused: bool,
    /// Open garlands: monitor → window label.
    windows: HashMap<MonitorKey, String>,
    next_id: u32,
}

impl State {
    pub fn new(settings: Settings) -> Self {
        Self {
            inner: Mutex::new(Inner {
                settings,
                paused: false,
                windows: HashMap::new(),
                next_id: 0,
            }),
        }
    }

    pub fn paused(&self) -> bool {
        self.inner.lock().unwrap().paused
    }
}

fn key(monitor: &Monitor) -> MonitorKey {
    let pos = monitor.position();
    (monitor.name().cloned().unwrap_or_default(), pos.x, pos.y)
}

/// Brings the garland windows in line with the connected monitors:
/// creates, closes, recreates and re-places windows as needed.
/// Must run on the main thread.
pub fn sync(app: &AppHandle) {
    let monitors = match app.available_monitors() {
        Ok(m) if !m.is_empty() => m,
        // No information (e.g. lid closed): leave the current windows alone.
        _ => return,
    };
    let state = app.state::<State>();
    let mut inner = state.inner.lock().unwrap();
    let (settings, paused) = (inner.settings, inner.paused);

    // Create or fix first, close afterwards, so there is never a moment with no window.
    let mut wanted = HashMap::new();
    for monitor in &monitors {
        let k = key(monitor);
        let p = placement::compute(monitor, settings.size, settings.mode);
        let existing = inner
            .windows
            .get(&k)
            .and_then(|label| app.get_webview_window(label));
        match existing {
            Some(window) => {
                if !placement::matches(&window, p) {
                    let _ = placement::apply(&window, p);
                }
            }
            None => {
                // New monitor, or a window closed by someone else (R7.2).
                let label = format!("lights-top-{}", inner.next_id);
                inner.next_id += 1;
                match create_window(app, &label, p, settings, paused) {
                    Ok(()) => {
                        inner.windows.insert(k.clone(), label);
                    }
                    Err(e) => eprintln!("cozy-lights: could not create {label}: {e}"),
                }
            }
        }
        wanted.insert(k, ());
    }

    // Close the garlands of monitors that are gone.
    let gone: Vec<MonitorKey> = inner
        .windows
        .keys()
        .filter(|k| !wanted.contains_key(*k))
        .cloned()
        .collect();
    for k in gone {
        if let Some(label) = inner.windows.remove(&k) {
            if let Some(window) = app.get_webview_window(&label) {
                let _ = window.destroy();
            }
        }
    }
}

/// Starts the monitor watcher thread (R7.1).
pub fn start_watcher(app: &AppHandle) {
    let app = app.clone();
    thread::spawn(move || loop {
        thread::sleep(POLL_INTERVAL);
        let handle = app.clone();
        if app.run_on_main_thread(move || sync(&handle)).is_err() {
            break; // event loop gone: the app is exiting
        }
    });
}

/// Changes appearance settings (size, edges, colors, bulbs, speed, glow): saves
/// them, re-places every window (size and edges change its geometry), then tells
/// the WebViews (001 R10.2, 004 R1.2, 006 R5.1).
pub fn set_appearance(app: &AppHandle, change: impl FnOnce(&mut Settings)) {
    update_settings(app, change);
    sync(app);
    let _ = app.emit("garland:appearance", settings(app).appearance());
}

/// Moves every garland on top of windows or to the desktop (002 R6.2).
pub fn set_layer(app: &AppHandle, layer: Layer) {
    update_settings(app, |s| s.layer = layer);
    let labels: Vec<String> = {
        let state = app.state::<State>();
        let inner = state.inner.lock().unwrap();
        inner.windows.values().cloned().collect()
    };
    for label in labels {
        if let Some(window) = app.get_webview_window(&label) {
            apply_layer(&window, layer);
        }
    }
}

/// Puts a window on top of windows or on the desktop (002 design §8).
/// On macOS each call sets the window level, so the order matters.
fn apply_layer(window: &WebviewWindow, layer: Layer) {
    let result = match layer {
        Layer::Top => window
            .set_always_on_bottom(false)
            .and_then(|()| window.set_always_on_top(true)), // 001 R2.3
        Layer::Desktop => window
            .set_always_on_top(false)
            .and_then(|()| window.set_always_on_bottom(true)),
    };
    if let Err(e) = result {
        eprintln!("cozy-lights: could not change the window layer: {e}");
    }
}

/// Current settings.
pub fn settings(app: &AppHandle) -> Settings {
    app.state::<State>().inner.lock().unwrap().settings
}

/// Changes the settings and saves them.
pub fn update_settings(app: &AppHandle, change: impl FnOnce(&mut Settings)) {
    let snapshot = {
        let state = app.state::<State>();
        let mut inner = state.inner.lock().unwrap();
        change(&mut inner.settings);
        inner.settings
    };
    settings::save(app, &snapshot);
}

/// Pauses or resumes the animation in every window (R4.4).
pub fn set_paused(app: &AppHandle, paused: bool) {
    app.state::<State>().inner.lock().unwrap().paused = paused;
    let _ = app.emit("animation:paused", serde_json::json!({ "paused": paused }));
}

/// Creates one transparent, click-through garland window (design §2).
fn create_window(
    app: &AppHandle,
    label: &str,
    p: Placement,
    settings: Settings,
    paused: bool,
) -> tauri::Result<()> {
    // Initial state for main.js, available before it runs.
    let mut state = settings.appearance();
    state["paused"] = serde_json::json!(paused);
    let init = format!("window.__COZY__ = {state};");
    let layer = settings.layer;
    let window = WebviewWindowBuilder::new(app, label, WebviewUrl::App("index.html".into()))
        .title("Cozy Lights")
        .initialization_script(&init)
        .transparent(true) // R1.4
        .decorations(false) // R1.4
        .shadow(false) // R1.4
        .resizable(false)
        .always_on_top(layer == Layer::Top) // 001 R2.3, 002 R6
        .always_on_bottom(layer == Layer::Desktop) // 002 R6
        .skip_taskbar(true) // R2.4 (Windows)
        .visible_on_all_workspaces(true) // R2.5
        .focused(false) // R2.2
        .focusable(false) // R2.2
        .visible(false) // positioned first, shown afterwards
        .build()?;

    placement::apply(&window, p)?;
    window.set_ignore_cursor_events(true)?; // R2.1
    window.show()?;
    Ok(())
}
