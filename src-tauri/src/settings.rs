//! App settings and the settings file (001 design §13, 002 §4, 004 §4, 006 §1).

use std::fs;

use serde_json::{json, Value};
use tauri::{AppHandle, Manager};

const FILE_NAME: &str = "settings.json";

/// A setting with a fixed list of choices, shown as a tray submenu.
pub trait Choice: Copy + PartialEq + Send + Sync + 'static {
    const ALL: &'static [Self];
    /// Identifier in settings.json, events and the frontend.
    fn id(self) -> &'static str;
    /// Label in the tray menu.
    fn label(self) -> &'static str;
    fn from_id(id: &str) -> Option<Self> {
        Self::ALL.iter().copied().find(|c| c.id() == id)
    }
}

/// Defines a `Choice` enum: `Variant => "id", "Label"`. The ids are checked
/// against `src/config.js` by `tests/config.test.js`.
macro_rules! choice_enum {
    {
        $(#[$meta:meta])*
        pub enum $name:ident { $($variant:ident => $id:literal, $label:literal),+ $(,)? }
    } => {
        $(#[$meta])*
        #[derive(Debug, Clone, Copy, PartialEq, Eq)]
        pub enum $name { $($variant),+ }

        impl Choice for $name {
            const ALL: &'static [Self] = &[$($name::$variant),+];
            fn id(self) -> &'static str {
                match self { $($name::$variant => $id),+ }
            }
            fn label(self) -> &'static str {
                match self { $($name::$variant => $label),+ }
            }
        }
    };
}

choice_enum! {
    /// Garland size (001 R10.1).
    pub enum Size {
        Small => "small", "Small",
        Medium => "medium", "Medium",
        Large => "large", "Large",
    }
}

impl Size {
    /// Default size on first launch (001 R10.3).
    pub const DEFAULT: Size = Size::Medium;

    /// Scale applied to every garland length. Must match `SIZES` in `src/config.js`.
    pub fn factor(self) -> f64 {
        match self {
            Size::Small => 0.5,
            Size::Medium => 0.7,
            Size::Large => 1.0,
        }
    }
}

choice_enum! {
    /// Where the garlands sit in the window stack (002 R6).
    pub enum Layer {
        Top => "top", "On Top of Windows",
        Desktop => "desktop", "On Desktop Only",
    }
}

choice_enum! {
    /// Top edge only, or all four edges (004 R1).
    pub enum Mode {
        Top => "top", "Top Only",
        Full => "full", "All Edges",
    }
}

choice_enum! {
    /// Color theme (006 R1).
    pub enum Theme {
        Classic => "classic", "Classic",
        WarmWhite => "warm-white", "Warm White",
        CoolWhite => "cool-white", "Cool White",
        RedGreen => "red-green", "Red & Green",
        BlueWhite => "blue-white", "Blue & White",
    }
}

choice_enum! {
    /// Bulbs on each festoon (006 R2).
    pub enum BulbsPerArc {
        Three => "3", "3",
        Four => "4", "4",
        Five => "5", "5",
        Six => "6", "6",
    }
}

impl BulbsPerArc {
    pub fn count(self) -> u64 {
        self.id().parse().unwrap_or(4)
    }
}

choice_enum! {
    /// Animation speed (006 R3).
    pub enum Speed {
        Slow => "slow", "Slow",
        Normal => "normal", "Normal",
        Fast => "fast", "Fast",
    }
}

choice_enum! {
    /// Halo strength (006 R4).
    pub enum Glow {
        Soft => "soft", "Soft",
        Normal => "normal", "Normal",
        Strong => "strong", "Strong",
    }
}

choice_enum! {
    /// Light effect / program (005 R1).
    pub enum Effect {
        Alternate => "alternate", "Alternate",
        Twinkle => "twinkle", "Twinkle",
        Chase => "chase", "Chase",
        Waves => "waves", "Waves",
        Breathe => "breathe", "Breathe",
        BreatheFlash => "breathe-flash", "Breathe & Flash",
        Fill => "fill", "Fill",
        Steady => "steady", "Steady",
        Cycle => "cycle", "Cycle All",
        Shuffle => "shuffle", "Shuffle",
    }
}

choice_enum! {
    /// Bulb artwork (003 R1).
    pub enum BulbStyle {
        Classic => "classic", "Classic",
        Globe => "globe", "Globe",
        Star => "star", "Star",
        Bell => "bell", "Bell",
        Mix => "mix", "Mix",
    }
}

choice_enum! {
    /// Ornaments hanging from the top edge (003 R2).
    pub enum Ornaments {
        None => "none", "None",
        Classic => "classic", "Classic",
        Sweets => "sweets", "Sweets",
        Woodland => "woodland", "Woodland",
        Catalan => "catalan", "Catalan",
        All => "all", "All",
    }
}

/// Ornaments are suspended since 1.3.2 (003 R2): no submenu, none drawn.
/// The saved choice is kept so they can come back as they were.
pub const ORNAMENTS_ENABLED: bool = false;

impl Ornaments {
    /// Sets with a Tió and a caganer, placed at random (003 R2.9).
    pub fn has_specials(self) -> bool {
        matches!(self, Ornaments::Catalan | Ornaments::All)
    }
}

/// Everything the app remembers between runs.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Settings {
    pub size: Size,
    pub layer: Layer,
    pub mode: Mode,
    pub theme: Theme,
    pub bulbs_per_arc: BulbsPerArc,
    pub speed: Speed,
    pub glow: Glow,
    pub effect: Effect,
    pub bulb_style: BulbStyle,
    pub ornaments: Ornaments,
    /// Snowfall from the lights (010 R1).
    pub snow: bool,
    /// Whether the first-run "start at login" has been done (002 R1.2, R1.4).
    pub autostart_initialized: bool,
    /// Whether to check GitHub for a new version at startup (002 R2.6).
    pub check_updates: bool,
}

impl Default for Settings {
    /// The 1.0 look (006 R5.2), with the image bulbs of 003 (R1.2).
    fn default() -> Self {
        Settings {
            size: Size::DEFAULT,
            layer: Layer::Top,
            mode: Mode::Top,
            theme: Theme::Classic,
            bulbs_per_arc: BulbsPerArc::Four,
            speed: Speed::Normal,
            glow: Glow::Normal,
            effect: Effect::Alternate,
            bulb_style: BulbStyle::Classic,
            ornaments: Ornaments::None,
            snow: false,
            autostart_initialized: false,
            check_updates: true,
        }
    }
}

fn choice<C: Choice>(v: &Value, key: &str, default: C) -> C {
    v.get(key)
        .and_then(Value::as_str)
        .and_then(C::from_id)
        .unwrap_or(default)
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
            size: choice(&v, "size", d.size),
            layer: choice(&v, "layer", d.layer),
            mode: choice(&v, "mode", d.mode),
            theme: choice(&v, "theme", d.theme),
            bulbs_per_arc: v
                .get("bulbsPerArc")
                .and_then(Value::as_u64)
                .and_then(|n| BulbsPerArc::from_id(&n.to_string()))
                .unwrap_or(d.bulbs_per_arc),
            speed: choice(&v, "speed", d.speed),
            glow: choice(&v, "glow", d.glow),
            effect: choice(&v, "effect", d.effect),
            bulb_style: choice(&v, "bulbStyle", d.bulb_style),
            ornaments: choice(&v, "ornaments", d.ornaments),
            snow: v.get("snow").and_then(Value::as_bool).unwrap_or(d.snow),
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

    /// What the WebViews need to draw (event `garland:appearance`, 004 §4).
    pub fn appearance(self) -> Value {
        json!({
            "size": self.size.id(),
            "mode": self.mode.id(),
            "theme": self.theme.id(),
            "bulbsPerArc": self.bulbs_per_arc.count(),
            "speed": self.speed.id(),
            "glow": self.glow.id(),
            "effect": self.effect.id(),
            "bulbStyle": self.bulb_style.id(),
            "ornaments": self.ornaments.id(),
            "snow": self.snow,
        })
    }

    pub fn to_json(self) -> String {
        let mut v = self.appearance();
        v["layer"] = json!(self.layer.id());
        v["autostartInitialized"] = json!(self.autostart_initialized);
        v["checkUpdates"] = json!(self.check_updates);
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
            r#"{"size":"huge","autostartInitialized":true,"checkUpdates":"yes","bulbsPerArc":9,"theme":"red-green"}"#,
        );
        assert_eq!(s.size, Size::Medium);
        assert!(s.autostart_initialized);
        assert!(s.check_updates);
        assert_eq!(s.bulbs_per_arc, BulbsPerArc::Four);
        assert_eq!(s.theme, Theme::RedGreen);
    }

    #[test]
    fn old_files_are_read() {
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
    fn bulbs_per_arc_is_a_number() {
        let s = Settings::from_json(r#"{"bulbsPerArc":6}"#);
        assert_eq!(s.bulbs_per_arc, BulbsPerArc::Six);
        assert_eq!(s.appearance()["bulbsPerArc"], 6);
        assert_eq!(
            Settings::from_json(r#"{"bulbsPerArc":"6"}"#).bulbs_per_arc,
            BulbsPerArc::Four
        );
    }

    #[test]
    fn round_trip() {
        let s = Settings {
            size: Size::Small,
            layer: Layer::Desktop,
            mode: Mode::Full,
            theme: Theme::BlueWhite,
            bulbs_per_arc: BulbsPerArc::Three,
            speed: Speed::Fast,
            glow: Glow::Strong,
            effect: Effect::BreatheFlash,
            bulb_style: BulbStyle::Star,
            ornaments: Ornaments::Catalan,
            snow: true,
            autostart_initialized: true,
            check_updates: false,
        };
        assert_eq!(Settings::from_json(&s.to_json()), s);
    }
}
