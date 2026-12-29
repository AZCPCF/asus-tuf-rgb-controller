# ASUS TUF RGB Controller

Independent Linux keyboard lighting utility for the ASUS TUF Gaming F15 FX506HC. Built with Tauri 2, Rust, React and TypeScript. This community project is unaffiliated with ASUS.

![Lighting editor with a blue keyboard preview and brightness controls](docs/lighting.png)

## Install

### APT repository

On Linux Mint 22, Ubuntu 24.04 or Debian 12 amd64 with curl and APT 2.4+, add this signed repository once. The checksum verifies the source file and its embedded public key.

```sh
src=$(mktemp) &&
curl -fsSL https://azcpcf.github.io/asus-tuf-rgb-controller/asus-tuf-rgb-controller.sources -o "$src" &&
echo "8593898d47f66698d2bee0edef669c873bac0e549a8176bbb20bb276a1b838cd  $src" | sha256sum -c - &&
sudo install -m 644 "$src" /etc/apt/sources.list.d/asus-tuf-rgb-controller.sources &&
rm "$src" &&
sudo apt update &&
sudo apt install asus-tuf-rgb-controller
```

Launch `tuf-rgb-controller` as your regular user. Future versions published to this repository are available through normal APT upgrades. [Repository details, fingerprint and removal](docs/APT.md)

### Standalone installer

Download the amd64 Debian package and SHA256SUMS from the [latest release](https://github.com/AZCPCF/asus-tuf-rgb-controller/releases/latest). From their directory run

```sh
sha256sum -c SHA256SUMS
sudo apt install ./asus-tuf-rgb-controller_amd64.deb
tuf-rgb-controller
```

The local Mint 22.3 build requires glibc 2.39 or newer. Mint 22 and Ubuntu 24.04 are the initial distribution targets. CI is configured for Debian 12. Other versions remain unverified. See [installation and removal](docs/INSTALLATION.md) for runtime dependencies, login and troubleshooting.

## Using the controller

In the v0.1.4 source build, choose Static, Breathing, Color cycle or Flash in Lighting. Breathing and Color cycle have short local previews. Apply sends the effect once and the keyboard runs it independently. To stop an animation, choose Static and Apply. Flash produces repeated flashes on the physical keyboard. Avoid it if sensitive to flashing lights. The controller asks before starting Flash, including from profiles. Only Static supports Save to BIOS.


- Try swatches directly in Overview. Open Lighting to adjust the preview with a color picker, HEX, RGB or presets. Apply sends one request. Brightness only preserves the existing color. Refresh reads hardware on demand.
- Start from Daylight, Gaming or Night on a supported FX506HC. These are editable drafts. Save, edit, duplicate or delete named profiles. Exchange profiles as versioned JSON by copying and pasting. Recent colors are kept locally.
- Review experimental behavior flags separately. Firmware RGB save requires its own confirmation. No lighting changes occur at launch.
- Administrators can [opt in selected accounts](docs/INSTALLATION.md#optional-password-free-temporary-lighting) for password-free temporary color and brightness. BIOS and behavior changes remain protected.
- Choose English or Persian, configure login and use **Minimize to tray** on compatible desktops to release the editor and keep your draft. No telemetry, updater or polling loop.

![Overview with hardware detection and brightness](docs/overview.png)

Both captures show the actual production app before system installation. The missing helper warning is expected in this state. The keyboard graphic renders a draft. The driver cannot report the current RGB color.

## Compatibility

| Laptop | Available evidence | Limitations |
| --- | --- | --- |
| TUF Gaming F15 FX506HC | Real device discovery on kernel 6.14, brightness 0–3, owner-confirmed Static, Breathing, Color cycle and Flash at Normal | No observed wave. BIOS persistence and behavior flags remain unverified |
| Other models | Read-only diagnostics | No writes enabled |

If controls are missing, check Settings, the exact DMI string and the LED argument headings. Install the Debian package for the privileged helper and use a desktop PolicyKit agent. Never launch the GUI as root. See [hardware support](docs/HARDWARE_SUPPORT.md) and [security](SECURITY.md).

## Development

After installing [build dependencies](docs/DEVELOPMENT.md), run

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm tauri dev
```

Build with `scripts/package.sh`. Artifacts appear in release/. Review [architecture](docs/ARCHITECTURE.md), [tests and measurements](docs/TESTING.md), [milestones](docs/MILESTONES.md) and [contribution guidance](CONTRIBUTING.md) before proposing a change. Include fixture tests for new hardware. Licensed under [MIT](LICENSE).
