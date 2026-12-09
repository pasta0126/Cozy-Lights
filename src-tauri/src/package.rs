//! Running from the Microsoft Store package (008, design §2).
//!
//! One executable serves the GitHub builds and the MSIX package (R4.4); this
//! module tells them apart at runtime and wraps the package-only Windows APIs.
//! Outside Windows everything reports "not packaged".

/// `TaskId` of the startup task in `packaging/msix/AppxManifest.template.xml`.
#[cfg_attr(not(windows), allow(dead_code))]
const STARTUP_TASK_ID: &str = "CozyLightsStartup";
/// `Application Id` in the manifest.
#[cfg_attr(not(windows), allow(dead_code))]
const APP_ID: &str = "CozyLights";

#[cfg(windows)]
mod imp {
    use std::sync::OnceLock;

    use windows::core::HSTRING;
    use windows::ApplicationModel::{Package, StartupTask, StartupTaskState};
    use windows::Services::Store::StoreContext;

    fn family() -> &'static Option<String> {
        static FAMILY: OnceLock<Option<String>> = OnceLock::new();
        FAMILY.get_or_init(|| {
            Package::Current()
                .and_then(|p| p.Id())
                .and_then(|id| id.FamilyName())
                .map(|name| name.to_string())
                .ok()
        })
    }

    pub fn family_name() -> Option<String> {
        family().clone()
    }

    fn task() -> windows::core::Result<StartupTask> {
        StartupTask::GetAsync(&HSTRING::from(super::STARTUP_TASK_ID))?.join()
    }

    fn is_on(state: StartupTaskState) -> bool {
        state == StartupTaskState::Enabled || state == StartupTaskState::EnabledByPolicy
    }

    pub fn startup_task_enabled() -> bool {
        match task().and_then(|t| t.State()) {
            Ok(state) => is_on(state),
            Err(e) => {
                eprintln!("cozy-lights: could not read the startup task: {e}");
                false
            }
        }
    }

    pub fn set_startup_task(on: bool) -> bool {
        let result = task().and_then(|t| {
            if on {
                t.RequestEnableAsync()?.join()
            } else {
                t.Disable()?;
                t.State()
            }
        });
        match result {
            Ok(state) => is_on(state),
            Err(e) => {
                eprintln!("cozy-lights: could not change the startup task: {e}");
                startup_task_enabled()
            }
        }
    }

    pub fn store_latest_version() -> Result<Option<(u16, u16, u16)>, String> {
        let updates = StoreContext::GetDefault()
            .and_then(|c| c.GetAppAndOptionalStorePackageUpdatesAsync())
            .and_then(|op| op.join())
            .map_err(|e| e.to_string())?;
        let mut latest = None;
        for i in 0..updates.Size().map_err(|e| e.to_string())? {
            let v = updates
                .GetAt(i)
                .and_then(|u| u.Package())
                .and_then(|p| p.Id())
                .and_then(|id| id.Version())
                .map_err(|e| e.to_string())?;
            let v = (v.Major, v.Minor, v.Build);
            if latest.is_none_or(|l| v > l) {
                latest = Some(v);
            }
        }
        Ok(latest)
    }
}

#[cfg(not(windows))]
mod imp {
    pub fn family_name() -> Option<String> {
        None
    }
    pub fn startup_task_enabled() -> bool {
        false
    }
    pub fn set_startup_task(_on: bool) -> bool {
        false
    }
    pub fn store_latest_version() -> Result<Option<(u16, u16, u16)>, String> {
        Ok(None)
    }
}

/// Whether the app runs from the MSIX package (the Store build).
pub fn is_packaged() -> bool {
    imp::family_name().is_some()
}

/// The package family name, used for the Store page link.
pub fn family_name() -> Option<String> {
    imp::family_name()
}

/// The package's AppUserModelID, under which its toasts must be shown (design §5).
#[cfg_attr(not(windows), allow(dead_code))]
pub fn aumid() -> Option<String> {
    family_name().map(|f| format!("{f}!{APP_ID}"))
}

/// Whether the package's startup task is on (R2.2).
pub fn startup_task_enabled() -> bool {
    imp::startup_task_enabled()
}

/// Turns the startup task on or off; returns the resulting real state (R2.2, R2.4).
pub fn set_startup_task(on: bool) -> bool {
    imp::set_startup_task(on)
}

/// The highest version the Store offers as an update for this package, as
/// `(major, minor, build)`; `None` when there is none (R3.2, R3.7).
pub fn store_latest_version() -> Result<Option<(u16, u16, u16)>, String> {
    imp::store_latest_version()
}
