//! About window and its links (009).

use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_opener::OpenerExt;

use crate::garlands;

const LABEL: &str = "about";

/// The only addresses the About window can open (009 R3.1).
fn link_url(link: &str) -> Option<&'static str> {
    match link {
        "github" => Some("https://github.com/pasta0126/Cozy-Lights"),
        "issues" => Some("https://github.com/pasta0126/Cozy-Lights/issues/new/choose"),
        "coffee" => Some("https://buymeacoffee.com/pasta0126"),
        _ => None,
    }
}

/// Opens one of the fixed links in the default browser. The page passes a
/// name, never a URL, so nothing else can be opened (009 design §3).
#[tauri::command]
pub fn open_link(app: AppHandle, link: String) -> Result<(), String> {
    let url = link_url(&link).ok_or_else(|| format!("unknown link: {link}"))?;
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|e| e.to_string())
}

/// Shows the About window, or brings it to the front if it is open (009 R1.2).
pub fn show(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
        return;
    }
    // Current colors, glow and effect for the mini garland.
    let init = format!(
        "window.__COZY__ = {};",
        garlands::settings(app).appearance()
    );
    let built = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App("about.html".into()))
        .title("About Cozy Lights")
        .initialization_script(&init)
        .inner_size(400.0, 580.0)
        .resizable(false)
        .maximizable(false)
        .minimizable(false)
        .decorations(false) // the page draws a rounded card (009 design §1)
        .transparent(true)
        .shadow(false)
        .center()
        .focused(true)
        .build();
    match built {
        Ok(window) => {
            let _ = window.set_focus();
        }
        Err(e) => eprintln!("cozy-lights: could not open the About window: {e}"),
    }
}

#[cfg(test)]
mod tests {
    use super::link_url;

    #[test]
    fn only_fixed_https_links() {
        for name in ["github", "issues", "coffee"] {
            assert!(link_url(name).unwrap().starts_with("https://"));
        }
        assert!(link_url("https://example.com").is_none());
        assert!(link_url("").is_none());
    }
}
