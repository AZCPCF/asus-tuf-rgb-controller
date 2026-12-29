# 0.1.4 (local)

Add FX506HC Breathing, Color cycle and Flash after physical verification. Animated modes are temporary only. Breathing and Color cycle have short reduced-motion-aware previews. Flash is limited to Normal speed and requires confirmation in the GUI. Password-free lighting access now includes these effects.

# 0.1.3

Reduce memory use in the open editor on X11. Draw the keyboard glow and shadow without full-board blur filters. Add an optional navigation stress test and report swap separately. Wayland keeps its default renderer. Lighting permissions, settings and login behavior are unchanged.

# 0.1.2

Minimized login starts without a webview on supported desktops. Closing to tray or using Minimize to tray releases the renderer while preserving the lighting draft. The FX506HC editor labels mode 0 Static after physical confirmation at Normal speed. Hardware permissions are unchanged.

# 0.1.1

Separate temporary lighting from firmware and behavior changes. Add optional active-local access for accounts in the administrator-managed tuf-rgb-lighting group. No account is added automatically. All applications in an enrolled session can change temporary RGB and brightness. Restart the desktop application after upgrading.

# 0.1.0

Initial development release for Linux amd64. Includes FX506HC mode 0 color, hardware brightness, a draft keyboard preview, named JSON profiles, experimental behavior flags, separate BIOS confirmation, English and Persian UI, login preferences and an optional tray.

Download the Debian package and SHA256SUMS to one directory, then run

```sh
sha256sum -c SHA256SUMS
sudo apt install ./asus-tuf-rgb-controller_amd64.deb
tuf-rgb-controller
```

A desktop PolicyKit agent is required for writes. Confirm your package's libc6 requirement with `dpkg-deb -I`. Firmware persistence, flag behavior and live helper authorization still require physical verification. No other effect modes or AppImage are included.
