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
