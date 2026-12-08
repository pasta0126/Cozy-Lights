# 011 — Lights stay on top after login · Design

**Status:** Approved (2026-12-08)
**Requirements:** [requirements.md](requirements.md) (approved)

## 1. Cause

`create_window` (`garlands.rs`) sets the layer only through the builder (`always_on_top` / `always_on_bottom`) while the window is still hidden, then shows it. At login the app (LaunchAgent, 002 R1) starts before the session is settled, and the window level set at that moment does not survive. The tray's *Show Lights* calls `apply_layer` on a running window, which sets the level again; that is why switching back and forth fixes it.

## 2. Change

All in `garlands.rs`; nothing changes in the WebView, settings or tray.

- **After show (R1.1):** `create_window` calls `apply_layer(&window, layer)` right after `window.show()`. The builder options stay, so the window never appears at the wrong level even for a moment.
- **Re-assert (R1.2):** the monitor watcher already runs `sync` on the main thread every second (001 R7.1). At the end of `sync`, call `apply_layer` on every open garland with the current `settings.layer`. A new helper `reassert_layer(app, &inner)` does it, reusing `apply_layer`.
  - **macOS only** (`#[cfg(target_os = "macos")]`): there it is just `setLevel:` with the same value, which does nothing visible when the level is already right. On Windows the same calls are `SetWindowPos(HWND_TOPMOST / HWND_BOTTOM)`, which reorder windows; the bug has not been seen there, so Windows keeps today's behavior plus the after-show call.
  - Errors are not logged on every tick (only `set_layer` and `create_window` keep logging), so a failing call cannot flood stderr.
- **R1.3:** `apply_layer` only changes the window level; it does not touch focus, geometry or the WebView, so the animation is not affected.

## 3. Tests

- The level cannot be read back through Tauri, so there is no unit test for it. Existing Rust and JS tests must still pass.
- User check on macOS (installed 1.4.1): N1–N4 in [tasks.md](tasks.md).

## 4. Risks

1. **The cause is a hypothesis** (it could not be reproduced without restarting). The once-a-second re-assert covers any cause that resets the level, so the fix does not depend on it being exactly right.
2. **Cost and flicker of the re-assert:** `apply_layer` makes two `setLevel:` calls per window per second (the first sets the normal level, the second the wanted one). Both run in the same main-thread turn, before the window server draws again, so nothing is seen in between; the cost is negligible next to the animation.
3. **If the user changes the placement from the tray**, the next tick uses the new setting (the settings are read under the same lock), so the two never fight.
