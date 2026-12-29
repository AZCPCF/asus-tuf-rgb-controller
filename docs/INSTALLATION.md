# Installation and removal

For package-manager updates, [add the signed APT source](../README.md#apt-repository) once and run `sudo apt install asus-tuf-rgb-controller`. See [APT repository details](APT.md) for removal and verification.

## Standalone Debian package
Use an amd64 desktop with a PolicyKit authentication agent, GTK 3, WebKitGTK 4.1, Ayatana AppIndicator and an ASUS WMI kernel interface. Mint 22.x and Ubuntu 24.04 are the primary targets for the local glibc 2.39 build. Debian 12 compatibility depends on a build made on the older baseline. GitHub releases are built on Debian 12. Check with `getconf GNU_LIBC_VERSION` and `dpkg-deb -I`. Do not replace system glibc.

From the directory containing the package and checksum, run

```sh
sha256sum -c SHA256SUMS
sudo apt install ./asus-tuf-rgb-controller_amd64.deb
tuf-rgb-controller
```

Alternatively open the package with your graphical installer. Launch from Utilities as a regular user. The default is administrator authentication for each change. Never enter a password into the application. Review Overview and Settings first. Adjust a draft in Lighting. Brightness only leaves RGB untouched. Apply sends the draft now. Save to BIOS sends the RGB command separately after confirmation. Profiles can be copied as versioned JSON through Export JSON and Import JSON.

The first run enables launch at login. Settings can disable it. Only login launches minimize, and only with a detected tray watcher and successful icon creation. With a tray, use **Minimize to tray** or close the window to release the editor. Reopening restores the draft. Ordinary taskbar minimize keeps the editor loaded. A window closed during a pending operation or dialog stays loaded to preserve that interaction. Use Quit from the tray to exit. If the panel disappears, relaunch to show the existing window. No lighting is applied on login.

## Optional password-free temporary lighting

Follow the [one-time setup and revocation instructions](releases/v0.1.1.md#enable-password-free-lighting-for-your-account). Version 0.1.1 uses a dedicated system group named `tuf-rgb-lighting`. An administrator can create this group and enroll only trusted desktop accounts after reviewing [the security scope](../SECURITY.md). Installation does not create memberships. Check for an existing group with the same name first. After membership changes, sign out completely and sign in again. Check group membership with `id -nG`.

On systems with JavaScript PolicyKit rules, temporary color and brightness requests from an enrolled active local account can then run without prompts across logins. All applications in that session share this access. To stop it, have the administrator remove the membership and sign out. Removing the package removes both helpers, the actions and the rule. Administrator-managed memberships survive removal and would take effect again on reinstall.

If a profile still prompts, check whether it includes behavior flags. BIOS saves and behavior changes always require administrator approval. Check that the session is active and local and that the installed package contains both executables under /usr/libexec. A missing rule or unsupported rule engine leaves administrator authentication in place.

## Troubleshooting
- Missing helper or policy means preview only. Reinstall the package and check `pkaction --action-id io.github.azcpcf.tufrgb.write`. For authorization failures check your desktop agent and active session.
- For unsupported devices inspect the DMI name and LED index files in [hardware support](HARDWARE_SUPPORT.md). Refresh after changing brightness with hotkeys. RGB readback is unavailable.
- If settings fail validation, close the app and back up the reported file before moving it aside. The next launch creates defaults. Configuration lives in `$XDG_CONFIG_HOME/io.github.azcpcf.tufrgb/settings.json`, normally below ~/.config.
- The tray entry opens the profile chooser for explicit Apply. A missing watcher leaves the window visible.

Disable login in Settings before uninstalling and quit. Run `sudo apt remove asus-tuf-rgb-controller`. Package removal deletes the helper, action and desktop assets. Profiles stay in your account. If necessary remove just the leftover personal login entry at `~/.config/autostart/tuf-rgb-controller.desktop`. Neither installation nor removal sends hardware commands. See [source builds](DEVELOPMENT.md).
