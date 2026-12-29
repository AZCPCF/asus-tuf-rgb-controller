# Installation and removal
Use an amd64 desktop with a PolicyKit authentication agent, GTK 3, WebKitGTK 4.1, Ayatana AppIndicator and an ASUS WMI kernel interface. Mint 22.x and Ubuntu 24.04 are the primary targets for the local glibc 2.39 build. Debian 12 compatibility depends on a build made on the older baseline. CI targets Debian 12 and has not run yet. Check with `getconf GNU_LIBC_VERSION` and `dpkg-deb -I`. Do not replace system glibc.

From the directory containing the package and checksum, run

```sh
sha256sum -c SHA256SUMS
sudo apt install ./asus-tuf-rgb-controller_amd64.deb
tuf-rgb-controller
```

Alternatively open the package with your graphical installer. Launch from Utilities as a regular user. The desktop asks for administrator authentication on changes. Never enter a password into the application. Review Overview and Settings first. Adjust a draft in Lighting. Brightness only leaves RGB untouched. Apply sends the draft now. Save to BIOS sends the RGB command separately after confirmation. Profiles can be copied as versioned JSON through Export JSON and Import JSON.

The first run enables launch at login. Settings can disable it. Only login launches minimize, and only with a detected tray watcher and successful icon creation. Closing hides the window in that case. Use Quit from the tray to exit. If the panel disappears, relaunch to show the existing window. No lighting is applied on login.

## Troubleshooting
- Missing helper or policy means preview only. Reinstall the package and check `pkaction --action-id io.github.azcpcf.tufrgb.write`. For authorization failures check your desktop agent and active session.
- For unsupported devices inspect the DMI name and LED index files in [hardware support](HARDWARE_SUPPORT.md). Refresh after changing brightness with hotkeys. RGB readback is unavailable.
- If settings fail validation, close the app and back up the reported file before moving it aside. The next launch creates defaults. Configuration lives in `$XDG_CONFIG_HOME/io.github.azcpcf.tufrgb/settings.json`, normally below ~/.config.
- The tray entry opens the profile chooser for explicit Apply. A missing watcher leaves the window visible.

Disable login in Settings before uninstalling and quit. Run `sudo apt remove asus-tuf-rgb-controller`. Package removal deletes the helper, action and desktop assets. Profiles stay in your account. If necessary remove just the leftover personal login entry at `~/.config/autostart/tuf-rgb-controller.desktop`. Neither installation nor removal sends hardware commands. See [source builds](DEVELOPMENT.md).
