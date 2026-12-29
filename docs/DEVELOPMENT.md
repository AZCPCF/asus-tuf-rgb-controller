# Building from source
Use Debian 12 or Mint 22 on x86_64 with Rust 1.94.0 including rustfmt and clippy, Node 22.12+ and pnpm 10.32.1. Install build dependencies following [Tauri's Debian guidance](https://v2.tauri.app/distribute/debian/).

```sh
sudo apt install build-essential pkg-config libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev libxdo-dev libssl-dev libdbus-1-dev pkexec
pnpm install --frozen-lockfile
pnpm tauri dev
```

Use a disposable account for development if you do not want the default login entry. Disable it in Settings before switching from the development binary to an installed one. Source builds use the same fixed system helper as packaged builds. Never authorize a user-writable helper.

Run the checks in [Testing](TESTING.md). Build and install with

```sh
scripts/package.sh
scripts/test-package.sh
sudo apt install ./release/asus-tuf-rgb-controller_amd64.deb
```

The packaging script compiles both locked crates, enables Tauri's custom protocol for bundled static assets, derives the minimum glibc symbol version and calls Tauri's Debian bundler. AppImage is deferred because both the helper and policy require system installation.

## Release process
Review the changes, run checks, inspect the package contents and record manual results. Push main to the intended repository. After successful Linux CI and release review, push the annotated v0.1.1 tag. The tag job rebuilds, runs checks and publishes the package with SHA256SUMS using the release job's write permission. Keep the package script, version metadata and workflow tag guard in sync.

Once the GitHub release is verified, [sign and publish the APT update](APT.md#publishing-a-stable-update) from the maintainer workstation.
