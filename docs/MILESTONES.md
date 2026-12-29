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
- [ ] 8 Publish repository
- [ ] 8 Release tagged artifacts

## Release gates
- [x] Check desktop entry, simulate dependency resolution, unpack/remove in a private dpkg root
- [x] Record native screenshots, warm startup and idle sample
- [ ] Verify older Debian baseline in hosted CI
- [ ] Verify physical changes and real desktop integration with owner consent
- [ ] Measure cold startup and tray usage
- [ ] Revisit standalone distribution once the system helper can be deployed separately

- [x] Refine lighting controls and keyboard artwork, verify native layouts at 1080×735 and 790×600
