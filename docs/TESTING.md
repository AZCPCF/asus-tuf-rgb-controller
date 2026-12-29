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
Targets for visible Overview after settling are under 200 MiB proportional memory across the process tree, under 0.5% of one core at idle, under two seconds to a visible window, and a package under 5 MiB. Before the keyboard redesign, on a private 1080×735 Xvfb server, DMA-BUF disabled, one release launch took 1.514 s to a visible window. This is a warm-cache sample, not a cold-start guarantee. Combined PSS of the desktop and two WebKit processes fell from 183 to 179.5 MiB between 15 and 45 seconds. CPU increased by one 100 Hz tick over 30 s, about 0.03% of one core. The archive was 3.47 MiB. Real desktop cold start remains unmeasured. See the tray measurements below.

To repeat, time process launch to first visible window with xdotool, wait 15 s, record Pss from each process's /proc/PID/smaps_rollup and fields 14 and 15 from /proc/PID/stat. Repeat 30 s later. Divide total CPU tick delta by CLK_TCK and elapsed seconds. Check for additional descendants. Record compositor, driver and display scale.

## FX506HC manual record
- [x] Linux Mint 22.3, kernel 6.14.0-37-generic. Exact product, vendor, attributes and current 3/3 brightness recorded in [Hardware support](HARDWARE_SUPPORT.md).
- [x] Owner confirmed steady cyan after the temporary mode 0 command at Normal.
- [x] Isolated first launch created a personal desktop entry with --login and displayed the window without a watcher.
- [ ] Install the package on a test system. Check the helper and policy are root-owned and non-writable by users. Start normally. Cancel authentication and verify no keyboard change.
- [x] Temporary helper brightness readback 3 → 2 → 3.
- [ ] Record original brightness. With the owner present, apply brightness only at each level, refresh after each, then restore the original value.
- [x] Only if the owner accepts losing the current unreadable RGB setting, disable behavior, choose #00B4FF and Normal, then Apply. Record visible response. Do not iterate modes.
- [ ] Only if the owner explicitly wants firmware persistence and knows how to restore a preferred color, review the BIOS dialog, first cancel, then confirm once. Reboot with autostart disabled and record visible results. Leave this unchecked otherwise. Do not test experimental behavior writes without separate model evidence.
- [ ] Test login with and without a watcher. Verify no authentication or hardware change, reopen, choose a profile, quit and disable login. Remove package and verify profiles remain, system action and helper are gone.

## 0.1.1 permission tests

Run `node tests/check-policy.mjs` to exercise the rule against mocked subjects and check the XML defaults. The package check repeats these assertions on the extracted files. Hardware fixtures cover mixed requests, BIOS rejection, paths, invalid values and volatile commands. The CLI test also checks the temporary executable selects the restricted handler.

On an installed test system, inspect both actions with pkaction. Check the temporary action in an opted-in active local session, an unenrolled account, and a remote session. Verify the protected action still requires authentication without approving any firmware write. Repeat after logout and login, then remove membership and verify access reverts. On Mint 22.3 the local 0.1.1 package was installed and the controller relaunched. An empty temporary request reached the helper without a prompt and was rejected before writing. The protected action required authentication. Remote sessions and revocation remain unverified. Temporary writes were verified separately on the FX506HC.

## Tray memory verification

On Mint 22.3, the old and optimized release builds ran sequentially under isolated Xvfb displays with temporary configuration, a private D-Bus watcher, and DMA-BUF disabled. Values are summed proportional set sizes (MiB) for the application and its WebKit children. These are individual samples, not maximums or universal guarantees.

| State | 0.1.1 | Optimized build |
| --- | ---: | ---: |
| 8 seconds after tray login | 166.7 | 63.8 |
| 8 seconds after opening | 174.1 | 179.3 |
| 12 seconds after closing to tray | 169.4 | 96.9 |
| Second close, after 8 seconds | 173.0 | 96.6 |

The renderer exited on close. A WebKit network process stayed resident after first use. The visible editor showed no measured saving. PSS varies with other applications sharing libraries. Separate native checks covered draft restoration and the explicit tray button.

On Debian-based development machines install xvfb, xauth, dbus-daemon, python3-dbus, python3-gi and python3-xlib. Run `scripts/test-tray.sh` after a release build. It checks startup without a watcher, tray-only login, second-instance activation, renderer teardown, profile and status menu actions and explicit Quit. It never requests a hardware write.

On the FX506HC running the installed 0.1.2 package under Mint 22.3, the process tree used 235.1 MiB PSS six seconds after launch and 122.0 MiB twelve seconds after closing to the tray. Launching again reopened the editor in the running process. The reopened application used 237.2 MiB about 20 seconds later, above the 200 MiB visible target. These desktop readings are separate from the controlled Xvfb comparison.

## Open editor on Mint X11

On the FX506HC under Mint 22.3, the installed 0.1.2 binary and the optimized release build ran sequentially at 1080×735 on the real X11 desktop. Each had temporary settings, a private D-Bus session and a tray watcher. Measurements sum PSS across the controller and both WebKit children. SwapPSS was zero throughout. Shared library residency and system load affect these samples.

| Sample (MiB PSS) | 0.1.2 | Optimized | Optimized repeat |
| --- | ---: | ---: | ---: |
| Overview at 12 s | 245.8 | 189.2 | 192.0 |
| Profiles | 251.9 | 191.5 | 190.9 |
| Back on Overview | 258.4 | 195.1 | 194.5 |
| 5 s after 20 rapid page switches | 282.7 | 201.4 | 201.9 |
| 25 s after switches | — | — | 198.0 |

The 200 MiB target applies to the settled open editor. It is not a peak limit. Median tray menu selection to visible page change was 65 ms on 0.1.2 and 35 and 62 ms in the two optimized runs. On a separate private Xvfb desktop, 20 alternating red and cyan preview clicks gave a median 62 ms to a changed key pixel on 0.1.2 and 60 ms on the optimized build. These small samples check for regressions and do not establish a guaranteed speedup.

Run `TUF_BENCH_OPEN=1 scripts/test-tray.sh` to exercise the navigation sequence on Xvfb. Pass a release binary path as the first argument to compare builds. Use a single test build at a time. Xvfb memory differs from the hardware desktop. To repeat on Mint, quit the previous instance, launch the release build and sum the Pss and SwapPss lines in /proc/PID/smaps_rollup for the app and each child at the intervals above. Alternate Profiles and Overview ten times without applying a profile.

## Installed 0.1.3 on the FX506HC

The local Mint 22.3 amd64 package was installed over 0.1.2 on kernel 6.14.0-37-generic. Its executable matched the extracted package. The login entry and saved minimized and tray settings were enabled. The installed command `/usr/bin/tuf-rgb-controller --login` ran in the existing X11 session. This exercises the login path without a logout or cold boot.

| Desktop state | Combined PSS (MiB) |
| --- | ---: |
| Login after 7 s, no WebKit child | 35.4 |
| Open after 12 s | 196.5 |
| Open after another 15 s | 193.0 |
| Closed to tray after 12 s, renderer exited | 128.1 |
| Reopened after 12 s | 194.7 |

SwapPSS was zero. The open process tree consumed 0.07% of one core over the 15 s idle interval. From a second launch to a painted keyboard, first open took 2.109 s and reopening took 0.412 s. First paint slightly exceeded the two-second goal. Secondary launchers reported a missing AT-SPI bus socket. Screen reader integration was not verified.

In a separate isolated Xvfb session, the installed binary took 1.804 s to paint with the X11 defaults. For 20 clicks per category the median and 95th percentile were 65 and 82 ms for preview color changes, 56 and 79 ms for navigation. A system-renderer comparison run measured 35 and 43 ms for color changes and 35 and 58 ms for navigation. These are individual runs on a virtual display. The optimized path trades some latency in this comparison for lower resident memory. No physical lighting changes were requested.

## Animation verification on FX506HC

The [physical observations](HARDWARE_SUPPORT.md#fx506hc-animations) are for Linux Mint 22.3 and kernel 6.14.0-37-generic. To repeat, record brightness and a preferred static color first. Choose one supported effect at Normal, then Apply. Observe for up to 15 seconds, return to Static and Apply, then check brightness again. Skip Flash if anyone nearby may be sensitive to flashing lights. Its on-screen preview must stay still. Never cycle through numeric modes or use firmware writes for this check.

In the 0.1.4 package on an isolated X11 display, sampled preview pixels dimmed and recovered for Breathing, changed hues for Color cycle and stayed constant for Flash. The two animations ended automatically. Check the effect selector, brightness and actions at 790×600 and 1080×735. Profiles must retain mode and speed, and applying a Flash profile must prompt again.
