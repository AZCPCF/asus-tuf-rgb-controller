# Verification
From the repository root after installing dependencies:

```sh
pnpm lint && pnpm exec tsc && pnpm test
(cd hardware && cargo fmt --check && cargo test --locked && cargo clippy --locked --all-targets -- -D warnings)
scripts/package.sh && scripts/test-package.sh
(cd src-tauri && cargo fmt --check && cargo clippy --locked --release --features tauri/custom-protocol --all-targets -- -D warnings && cargo test --locked --release --features tauri/custom-protocol)
(cd release && sha256sum -c SHA256SUMS)
apt-get -s install ./release/asus-tuf-rgb-controller_amd64.deb
```

Local 0.1.0 results on Mint 22.3 x86_64 with Rust 1.94.0, Node 26 and pnpm 10.32.1:

- 12 Vitest checks passed. Overview shortcuts, starter drafts, React edits, profile exchange, confirmation, login, permission failure, behavior flags and brightness run against mocked IPC. The profile format fixture is also consumed by Rust.
- 5 Rust tests passed across the two crates. Real helper subprocess tests use malformed requests only. Valid write tests target temporary fixtures. Formatting, Clippy, TypeScript, ESLint and production builds passed.
- Native Tauri startup and navigation ran under Xvfb with a private D-Bus session, isolated home and real read-only hardware discovery. The installed GTK and WebKitGTK runtime libraries were linked using local pkg-config metadata because development packages were unavailable. CI uses standard development packages.
- Desktop entry validation, package inspection, SHA256, simulated apt resolution and temporary-root dpkg unpack/removal passed. Host installation, administrator authentication, tray interaction and CI remain pending.

## Resource sample
Targets for visible Overview after settling are under 200 MiB proportional memory across the process tree, under 0.5% of one core at idle, under two seconds to a visible window, and a package under 5 MiB. Before the keyboard redesign, on a private 1080×735 Xvfb server, DMA-BUF disabled, one release launch took 1.514 s to a visible window. This is a warm-cache sample, not a cold-start guarantee. Combined PSS of the desktop and two WebKit processes fell from 183 to 179.5 MiB between 15 and 45 seconds. CPU increased by one 100 Hz tick over 30 s, about 0.03% of one core. The archive was 3.47 MiB. Hidden tray memory and real desktop cold start are unmeasured.

To repeat, time process launch to first visible window with xdotool, wait 15 s, record Pss from each process's /proc/PID/smaps_rollup and fields 14 and 15 from /proc/PID/stat. Repeat 30 s later. Divide total CPU tick delta by CLK_TCK and elapsed seconds. Check for additional descendants. Record compositor, driver and display scale.

## FX506HC manual record
- [x] Linux Mint 22.3, kernel 6.14.0-37-generic. Exact product, vendor, attributes and current 3/3 brightness recorded in [Hardware support](HARDWARE_SUPPORT.md).
- [x] Owner reported the mode 0 color command. No complete effect names verified.
- [x] Isolated first launch created a personal desktop entry with --login and displayed the window without a watcher.
- [ ] Install the package on a test system. Check the helper and policy are root-owned and non-writable by users. Start normally. Cancel authentication and verify no keyboard change.
- [ ] Record original brightness. With the owner present, apply brightness only at each level, refresh after each, then restore the original value.
- [ ] Only if the owner accepts losing the current unreadable RGB setting, disable behavior, choose #00B4FF and Normal, then Apply. Record visible response. Do not iterate modes.
- [ ] Only if the owner explicitly wants firmware persistence and knows how to restore a preferred color, review the BIOS dialog, first cancel, then confirm once. Reboot with autostart disabled and record visible results. Leave this unchecked otherwise. Do not test experimental behavior writes without separate model evidence.
- [ ] Test login with and without a watcher. Verify no authentication or hardware change, reopen, choose a profile, quit and disable login. Remove package and verify profiles remain, system action and helper are gone.

## 0.1.1 permission tests

Run `node tests/check-policy.mjs` to exercise the rule against mocked subjects and check the XML defaults. The package check repeats these assertions on the extracted files. Hardware fixtures cover mixed requests, BIOS rejection, paths, invalid values and volatile commands. The CLI test also checks the temporary executable selects the restricted handler.

On an installed test system, inspect both actions with pkaction. Check the temporary action in an opted-in active local session, an unenrolled account, and a remote session. Verify the protected action still requires authentication without approving any firmware write. Repeat after logout and login, then remove membership and verify access reverts. On Mint 22.3 the local 0.1.1 package was installed and the controller relaunched. An empty temporary request reached the helper without a prompt and was rejected before writing. The protected action required authentication. Remote sessions, revocation and physical writes remain unverified.
