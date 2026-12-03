//! Garland size and the settings file (design §13, R10).

use std::fs;

use tauri::{AppHandle, Manager};

const FILE_NAME: &str = "settings.json";

/// Garland size (R10.1). Factors must match `SIZES` in `src/config.js`
/// (checked by `tests/config.test.js`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Size {
    Small,
    Medium,
    Large,
}

impl Size {
    pub const ALL: [Size; 3] = [Size::Small, Size::Medium, Size::Large];
    /// Default size on first launch (R10.3).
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

/// Reads the saved size. Missing, unreadable or invalid → default, silently (R10.4).
pub fn load(app: &AppHandle) -> Size {
    let Ok(dir) = app.path().app_config_dir() else {
        return Size::DEFAULT;
    };
    fs::read_to_string(dir.join(FILE_NAME))
        .ok()
        .and_then(|text| serde_json::from_str::<serde_json::Value>(&text).ok())
        .and_then(|v| v.get("size")?.as_str().and_then(Size::from_id))
        .unwrap_or(Size::DEFAULT)
}

/// Saves the size. Best effort: on failure the size still applies for this session.
pub fn save(app: &AppHandle, size: Size) {
    let Ok(dir) = app.path().app_config_dir() else {
        return;
    };
    let json = serde_json::json!({ "size": size.id() });
    if fs::create_dir_all(&dir).is_ok() {
        let _ = fs::write(dir.join(FILE_NAME), format!("{json:#}\n"));
    }
}
