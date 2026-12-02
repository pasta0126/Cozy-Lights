//! Position and size of the garland window (design §2, R1.1–R1.3).

use tauri::{AppHandle, PhysicalPosition, PhysicalSize, WebviewWindow};

/// Height of the Top-mode strip in logical pixels (R3.6).
/// Must match `CONFIG.stripHeight` in `src/config.js`.
pub const STRIP_HEIGHT_LOGICAL: f64 = 100.0;

/// Window geometry in physical pixels.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Placement {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
}

/// Computes the strip geometry from the primary monitor's work area, which
/// excludes the macOS menu bar and the Windows taskbar.
pub fn compute(app: &AppHandle) -> Option<Placement> {
    let monitor = app.primary_monitor().ok().flatten()?;
    let area = monitor.work_area();
    Some(Placement {
        x: area.position.x,
        y: area.position.y,
        width: area.size.width,
        height: (STRIP_HEIGHT_LOGICAL * monitor.scale_factor()).round() as u32,
    })
}

/// Applies a placement to the window.
pub fn apply(window: &WebviewWindow, p: Placement) -> tauri::Result<()> {
    window.set_size(PhysicalSize::new(p.width, p.height))?;
    window.set_position(PhysicalPosition::new(p.x, p.y))?;
    Ok(())
}
