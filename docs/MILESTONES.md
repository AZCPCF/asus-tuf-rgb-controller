# Release checklist
- [x] 0 Inspect workspace, Git, hardware and prerequisites
- [x] 0 Verify driver, plan architecture and identify risks
- [x] 1 Discover LED, validate mode and brightness, test fixtures
- [x] 2 Restrict helper, add policy, test failures
- [x] 3 Build desktop shell, overview, lighting and preview
- [x] 4 Add verified controls, profiles, exchange and firmware confirmation
- [x] 5 Persist settings, integrate login, tray and diagnostics
- [x] 6 Package desktop and policy, verify dependencies
- [ ] 6 Test system installation and removal
- [x] 7 Run tests, lint, build and fix regressions
- [x] 7 Measure desktop resource use
- [x] 8 Document, configure CI, review changes and secrets
- [x] 8 Publish repository
- [x] 8 Release tagged artifacts for v0.1.0

## Release gates
- [x] Check desktop entry, simulate dependency resolution, unpack/remove in a private dpkg root
- [x] Record native screenshots, warm startup and idle sample
- [x] Verify Debian 12 build in hosted CI for v0.1.0
- [x] Confirm static cyan at Normal and brightness 3 → 2 → 3 on FX506HC
- [x] Verify tray and no-tray lifecycle in isolated sessions
- [ ] Verify optional behavior and firmware persistence with owner consent
- [x] Measure tray memory before and after releasing the editor
- [ ] Measure cold startup
- [ ] Revisit standalone distribution once the system helper can be deployed separately

- [x] Refine lighting controls and keyboard artwork, verify native layouts at 1080×735 and 790×600
- [x] Publish v0.1.1 and verify the release assets
- [x] Sign the amd64 APT archive, test live installation resolution and verify the downloaded Debian package
- [x] Install 0.1.2 locally and verify tray memory and window reactivation on Mint
- [x] Publish v0.1.2 and verify the signed APT upgrade from 0.1.1
- [x] Measure settled open editor below 200 MiB PSS on Mint X11 and compare preview latency
- [x] Package, install and test 0.1.3 on FX506HC with Mint X11, including login command, idle CPU, memory, tray teardown and reactivation
- [ ] Verify a full desktop login after sign-out and repeat first-paint timing
- [x] Publish v0.1.3 and verify the signed APT upgrade from 0.1.2
- [x] Cross-check the FX506 family effect IDs and the Linux 6.14 WMI command format
- [x] Record visual observations on the FX506HC before enabling additional hardware animations
- [x] Verify on-screen animation previews, profile round trips and temporary-only writes
- [x] Install v0.1.4 locally and confirm the visible window and installed helpers match the tested package
