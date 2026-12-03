//! Position and size of a garland on its monitor (design §2, R1.1–R1.3, R1.6).

use tauri::{Monitor, PhysicalPosition, PhysicalSize, WebviewWindow};

use crate::settings::{Mode, Size};

/// Height of the Top-mode strip in logical pixels for the Large size (R3.6).
/// Must match `CONFIG.stripHeight` in `src/config.js` (checked by `tests/config.test.js`).
pub const STRIP_HEIGHT_LOGICAL: f64 = 100.0;

/// Tolerance, in physical px, when comparing the actual window geometry with
/// the wanted one (avoids re-applying on rounding differences).
const TOLERANCE: i64 = 2;

/// Window geometry in physical pixels.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Placement {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
}

/// Computes the window geometry from a monitor's work area, which excludes
/// the macOS menu bar and Dock and the Windows taskbar: a strip at its top
/// (Top mode) or the whole work area (Full mode, 004 design §1).
pub fn compute(monitor: &Monitor, size: Size, mode: Mode) -> Placement {
    let area = monitor.work_area();
    let height = match mode {
        Mode::Top => (STRIP_HEIGHT_LOGICAL * size.factor() * monitor.scale_factor()).round() as u32,
        Mode::Full => area.size.height,
    };
    Placement {
        x: area.position.x,
        y: area.position.y,
        width: area.size.width,
        height,
    }
}

/// Applies a placement. Position first, then size: on Windows, moving a window
/// onto a monitor with a different scale makes the OS rescale it, so a size set
/// before the move would be multiplied by the scale ratio (design §2, risk 7).
pub fn apply(window: &WebviewWindow, p: Placement) -> tauri::Result<()> {
    window.set_position(PhysicalPosition::new(p.x, p.y))?;
    window.set_size(PhysicalSize::new(p.width, p.height))?;
    if !matches(window, p) {
        window.set_position(PhysicalPosition::new(p.x, p.y))?;
        window.set_size(PhysicalSize::new(p.width, p.height))?;
    }
    Ok(())
}

/// Whether the window currently has the given geometry (within a small tolerance).
pub fn matches(window: &WebviewWindow, p: Placement) -> bool {
    let (Ok(pos), Ok(size)) = (window.outer_position(), window.outer_size()) else {
        return false;
    };
    let close = |a: i64, b: i64| (a - b).abs() <= TOLERANCE;
    close(pos.x.into(), p.x.into())
        && close(pos.y.into(), p.y.into())
        && close(size.width.into(), p.width.into())
        && close(size.height.into(), p.height.into())
}
