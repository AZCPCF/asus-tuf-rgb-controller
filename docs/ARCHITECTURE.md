# Trust boundaries
React owns a draft and explicit actions. The desktop process reads DMI and LED metadata on request, manages versioned user data and invokes pkexec with one of two fixed executables and one JSON operation. Only the small hardware crate is shared with the helper. The helper re-probes the real machine and validates the entire request before opening existing attributes. No shell, path arguments, polling, startup writes or firmware fallback.

Match exact DMI and argument headings independently. Add a model only after reviewing evidence and adding fixtures. Version 1 accepts only mode zero. State uses command zero alone, separately opted in because the driver documents flag positions but does not guarantee persistence semantics. RGB save excludes state and brightness. Multi-file writes cannot be atomic. Report partial failure and refresh brightness. Never infer RGB readback.

Risks include firmware variation, unavailable authorization agents, tray extensions and WebKit memory overhead. Fall back to read-only diagnostics and a visible window. Use Debian packaging for root-owned resources.

## Modules
- src/api.ts defines IPC types and conversion functions. App.tsx orchestrates page state and dialogs. Controls.tsx renders local edits and Profiles.tsx handles profile management. English and Persian strings are paired at use sites.
- src-tauri/src/main.rs registers five commands. park keeps an in-memory editor draft and destroys the webview when a tray exists. snapshot consumes any saved view once and reads the current device and settings, save manages a revisioned settings file, and apply and firmware delegate blocking authorization to a worker only on demand.
- config.rs validates and atomically renames JSON. desktop.rs integrates the [Tauri autostart plugin](https://v2.tauri.app/plugin/autostart/), single-instance handling and a watcher-dependent tray. permissions.rs invokes the fixed helper.
- hardware/src/lib.rs holds the device registry, typed serialization and preflight checks. The desktop routes temporary operations to tuf-lighting, which independently rejects firmware and behavior requests. The regular tuf-hardware binary remains administrator-only. Both share the argument parser in cli.rs. Tests inject an alternate root into private functions only.
- packaging/ contains the PolicyKit actions and the opt-in group rule. scripts/package.sh builds and bundles. The tag job runs only after the Linux verification job succeeds.

## Tray lifecycle
The window configuration uses create=false. Setup builds the window on demand unless a watcher and tray are present and a minimized login was requested. Closing to tray hides first. React sends the page, color, brightness, behavior draft and editing name to Rust. The window is destroyed unless a dialog or active task needs to stay open. Automatic last-window exit is prevented only with a tray. Explicit Quit exits. Reopening recreates the window and restores the draft without applying hardware settings or persisting unsaved changes.
