## Installing Cozy Lights

Cozy Lights is free and open source. Its builds are **not signed with a paid certificate**, so Windows and macOS show warnings the first time. The app needs **no administrator rights and no special permissions**, and the only network request it makes is a check for new versions on GitHub at startup (you can turn it off in the menu).

### Windows 10/11

| File | What it is |
|------|------------|
| `CozyLights-X.Y.Z-windows-setup.exe` | Installer for your user only (no admin, no UAC prompt). **Recommended.** |
| `CozyLights-X.Y.Z-windows-portable.exe` | Runs without installing. Keep it in a fixed folder: *Start at Login* points to where the file is. |

What you may see, and how to get past it:

1. **Browser download warning** ("isn't commonly downloaded" in Edge/Chrome): open the downloads list → **⋯** → **Keep** → **Show more** → **Keep anyway**.
2. **SmartScreen: "Windows protected your PC"** when opening the file: click **More info** → **Run anyway**. It appears once per downloaded file.
3. **Antivirus:** unsigned apps are occasionally flagged by mistake. If that happens, restore/allow the file in Windows Security → *Protection history*.
4. **Portable `.exe` doesn't start:** it needs Microsoft Edge WebView2, built into Windows 11 and up-to-date Windows 10. The installer adds it automatically if missing.

**Microsoft Store:** Cozy Lights is also on the [Microsoft Store](https://apps.microsoft.com/detail/9P6KQV0ZKVJK), which installs and updates it without any of the warnings above. A new version may reach the Store a few days after it appears here, while it is certified. If you switch, uninstall this version first: the two are separate apps with separate settings, and with both installed you would get two sets of lights. In the Store version, *Start at Login* is off until you turn it on, and updates come from the Store.

The garlands appear at the top of every monitor; the icon is in the system tray (it may be inside the **^** overflow area — drag it out to keep it visible).

### macOS (Apple Silicon and Intel)

1. Open the `.dmg` and **drag Cozy Lights to Applications**. Run it from there, not from the disk image or Downloads (otherwise *Start at Login* is not set up until you do).
2. **"Apple could not verify 'Cozy Lights' is free of malware…"** on first launch: click **Done**, then open **System Settings → Privacy & Security**, scroll down and click **Open Anyway** next to Cozy Lights, then confirm with **Open** (and your password or Touch ID if asked). On macOS 14 and earlier, right-click the app → **Open** → **Open** also works.
   - Terminal alternative: `xattr -dr com.apple.quarantine "/Applications/Cozy Lights.app"`
3. **"Background Items Added"** notice: that is *Start at Login* being set up. It is expected.
4. **Notifications permission:** the first time a new version is announced, macOS may ask to allow notifications. Either answer is fine: new versions also appear at the top of the menu.

The icon is in the menu bar; there is no Dock icon.

### The menu

Everything is in the menu bar (macOS) / tray (Windows) icon: **Pause Animation**, **Effect** (the light program), **Size**, **Edges** (top only or all four edges), **Show Lights** (on top or desktop only), **Colors**, **Bulbs per Arc**, **Speed**, **Glow**, **Start at Login**, **Check for Updates at Startup**, **About Cozy Lights…** and **Quit**. Every choice is remembered.

### On top or on the desktop only

By default the lights stay **on top of all windows**. To see them only on the bare desktop, behind your apps, choose **Show Lights → On Desktop Only** in the menu. The choice is remembered. On Windows, **Win+D** (Show desktop) keeps them visible on the desktop.

### Start at Login

It is turned on the first time you run the app. Turn it off from the menu (**Start at Login**), or in:
- Windows: **Settings → Apps → Startup**, or Task Manager → *Startup apps*;
- macOS: **System Settings → General → Login Items & Extensions**.

### Updates

At each start, Cozy Lights asks GitHub whether a newer version exists. If so, you get a notification and a **Download Cozy Lights X.Y.Z…** item at the top of the menu, which opens the release page. Nothing is downloaded or installed automatically. To update, install the new version over the old one (quit the app first).

### Uninstalling

Turn off **Start at Login** in the menu first, then **Quit Cozy Lights**.
- Windows: **Settings → Apps → Installed apps → Cozy Lights → Uninstall** (portable: delete the `.exe`). Settings live in `%APPDATA%\com.cozylights.app`.
- macOS: delete *Cozy Lights* from Applications. Settings live in `~/Library/Application Support/com.cozylights.app`; the login item in `~/Library/LaunchAgents` (a file named after Cozy Lights).
