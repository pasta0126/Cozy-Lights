//! App settings and the settings file (001 design §13, 002 design §4).

use std::fs;

use serde_json::{json, Value};
use tauri::{AppHandle, Manager};

const FILE_NAME: &str = "settings.json";

/// Garland size (001 R10.1). Factors must match `SIZES` in `src/config.js`
/// (checked by `tests/config.test.js`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Size {
    Small,
    Medium,
    Large,
}

impl Size {
    pub const ALL: [Size; 3] = [Size::Small, Size::Medium, Size::Large];
    /// Default size on first launch (001 R10.3).
    pub const DEFAULT: Size = Size::Medium;

    /// Scale applied to every garland length.
    pub fn factor(self) -> f64 {
        match self {
            Size::Small => 0.5,
            Size::Medium => 0.7,
            Size::Large => 1.0,
        }
    }

    /// Identifier used in settings.json, events and the frontend.
    pub fn id(self) -> &'static str {
        match self {
            Size::Small => "small",
            Size::Medium => "medium",
            Size::Large => "large",
        }
    }

    /// Label in the tray menu.
    pub fn label(self) -> &'static str {
        match self {
            Size::Small => "Small",
            Size::Medium => "Medium",
            Size::Large => "Large",
        }
    }

    pub fn from_id(id: &str) -> Option<Size> {
        Size::ALL.into_iter().find(|s| s.id() == id)
    }
}

/// Where the garlands sit in the window stack (002 R6).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Layer {
    /// Above regular windows (default, 002 R6.3).
    Top,
    /// Above the wallpaper, below every app window.
    Desktop,
}

impl Layer {
    pub const ALL: [Layer; 2] = [Layer::Top, Layer::Desktop];
    pub const DEFAULT: Layer = Layer::Top;

    pub fn id(self) -> &'static str {
        match self {
            Layer::Top => "top",
            Layer::Desktop => "desktop",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Layer::Top => "On Top of Windows",
            Layer::Desktop => "On Desktop Only",
        }
    }

    pub fn from_id(id: &str) -> Option<Layer> {
        Layer::ALL.into_iter().find(|l| l.id() == id)
    }
}

/// Everything the app remembers between runs.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Settings {
    /// Garland size (001 R10).
    pub size: Size,
    /// On top of windows or on the desktop only (002 R6).
    pub layer: Layer,
    /// Whether the first-run "start at login" has been done (002 R1.2, R1.4).
    pub autostart_initialized: bool,
    /// Whether to check GitHub for a new version at startup (002 R2.6).
    pub check_updates: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Settings {
            size: Size::DEFAULT,
            layer: Layer::DEFAULT,
            autostart_initialized: false,
            check_updates: true,
        }
    }
}

impl Settings {
    /// Parses settings leniently: each missing or invalid field falls back to
    /// its default on its own; anything unparseable gives the defaults (001 R10.4).
    pub fn from_json(text: &str) -> Settings {
        let d = Settings::default();
        let Ok(v) = serde_json::from_str::<Value>(text) else {
            return d;
        };
        Settings {
            size: v
                .get("size")
                .and_then(Value::as_str)
                .and_then(Size::from_id)
                .unwrap_or(d.size),
            layer: v
                .get("layer")
                .and_then(Value::as_str)
                .and_then(Layer::from_id)
                .unwrap_or(d.layer),
            autostart_initialized: v
                .get("autostartInitialized")
                .and_then(Value::as_bool)
                .unwrap_or(d.autostart_initialized),
            check_updates: v
                .get("checkUpdates")
                .and_then(Value::as_bool)
                .unwrap_or(d.check_updates),
        }
    }

    pub fn to_json(self) -> String {
        let v = json!({
            "size": self.size.id(),
            "layer": self.layer.id(),
            "autostartInitialized": self.autostart_initialized,
            "checkUpdates": self.check_updates,
        });
        format!("{v:#}\n")
    }
}

/// Reads the saved settings. Missing or unreadable file → defaults, silently.
pub fn load(app: &AppHandle) -> Settings {
    app.path()
        .app_config_dir()
        .ok()
        .and_then(|dir| fs::read_to_string(dir.join(FILE_NAME)).ok())
        .map(|text| Settings::from_json(&text))
        .unwrap_or_default()
}

/// Saves the settings. Best effort: on failure they still apply for this session.
pub fn save(app: &AppHandle, settings: &Settings) {
    let Ok(dir) = app.path().app_config_dir() else {
        return;
    };
    if fs::create_dir_all(&dir).is_ok() {
        if let Err(e) = fs::write(dir.join(FILE_NAME), settings.to_json()) {
            eprintln!("cozy-lights: could not save settings: {e}");
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defaults_when_missing_or_garbage() {
        assert_eq!(Settings::from_json(""), Settings::default());
        assert_eq!(Settings::from_json("not json"), Settings::default());
        assert_eq!(Settings::from_json("[]"), Settings::default());
        assert_eq!(Settings::from_json("{}"), Settings::default());
    }

    #[test]
    fn invalid_fields_fall_back_one_by_one() {
        let s = Settings::from_json(
            r#"{"size":"huge","autostartInitialized":true,"checkUpdates":"yes"}"#,
        );
        assert_eq!(s.size, Size::Medium);
        assert!(s.autostart_initialized);
        assert!(s.check_updates);
    }

    #[test]
    fn old_001_file_is_read() {
        let s = Settings::from_json(r#"{ "size": "large" }"#);
        assert_eq!(
            s,
            Settings {
                size: Size::Large,
                ..Settings::default()
            }
        );
    }

    #[test]
    fn layer_defaults_to_top() {
        assert_eq!(
            Settings::from_json(r#"{"layer":"middle"}"#).layer,
            Layer::Top
        );
        assert_eq!(
            Settings::from_json(r#"{"layer":"desktop"}"#).layer,
            Layer::Desktop
        );
    }

    #[test]
    fn round_trip() {
        let s = Settings {
            size: Size::Small,
            layer: Layer::Desktop,
            autostart_initialized: true,
            check_updates: false,
        };
        assert_eq!(Settings::from_json(&s.to_json()), s);
    }
}
