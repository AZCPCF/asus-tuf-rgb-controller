#!/usr/bin/env bash
set -euo pipefail
pnpm build
cargo build --manifest-path hardware/Cargo.toml --release --locked
cargo build --manifest-path src-tauri/Cargo.toml --release --locked --features tauri/custom-protocol
# Derive the glibc floor from all three binaries on this build host.
floor=$(readelf -V hardware/target/release/tuf-lighting hardware/target/release/tuf-hardware src-tauri/target/release/tuf-rgb-controller | grep -oE 'GLIBC_[0-9.]+' | sort -Vu | tail -1)
pnpm tauri bundle --ci -b deb -c "{\"bundle\":{\"linux\":{\"deb\":{\"depends\":[\"pkexec\",\"libglib2.0-bin\",\"libc6 (>= ${floor#GLIBC_})\"]}}}}"
mkdir -p release
cp "src-tauri/target/release/bundle/deb/ASUS TUF RGB Controller_0.1.4_amd64.deb" release/asus-tuf-rgb-controller_amd64.deb
cd release
sha256sum asus-tuf-rgb-controller_amd64.deb > SHA256SUMS
dpkg-deb -I asus-tuf-rgb-controller_amd64.deb
