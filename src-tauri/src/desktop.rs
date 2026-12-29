use crate::{path, Config, Result};
use tauri::{menu::MenuBuilder, tray::TrayIconBuilder, AppHandle, Manager};
use tauri_plugin_autostart::ManagerExt;

pub fn show(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}
pub fn login(app: &AppHandle, enabled: bool) -> Result<()> {
    let manager = app.autolaunch();
    if enabled {
        manager.enable()
    } else {
        manager.disable()
    }
    .map_err(|e| e.to_string())
}
pub fn settings(app: &AppHandle) -> Result<Config> {
    let mut c = Config::read(&path(app)?)?;
    c.login = app.autolaunch().is_enabled().map_err(|e| e.to_string())?;
    Ok(c)
}
fn tray(app: &AppHandle) -> tauri::Result<()> {
    let menu = MenuBuilder::new(app)
        .text("open", "Open ASUS TUF RGB Controller")
        .text("profiles", "Apply a profile…")
        .text("status", "Show current status")
        .separator()
        .text("quit", "Quit")
        .build()?;
    TrayIconBuilder::with_id("keyboard")
        .icon(app.default_window_icon().unwrap().clone())
        .menu(&menu)
        .on_menu_event(|app, event| {
            if event.id().as_ref() == "quit" {
                app.exit(0);
                return;
            }
            show(app);
            if let Some(w) = app.get_webview_window("main") {
                match event.id().as_ref() {
                    "profiles" => {
                        let _ = w.eval("window.dispatchEvent(new Event('profiles'))");
                    }
                    "status" => {
                        let _ = w.eval("window.dispatchEvent(new Event('status'))");
                    }
                    _ => {}
                }
            }
        })
        .build(app)?;
    Ok(())
}
pub fn start(app: &AppHandle) {
    let mut hide = false;
    if let Ok(p) = path(app) {
        if let Ok(mut c) = Config::read(&p) {
            if !p.exists() {
                c.login = login(app, true).is_ok();
                if let Err(e) = c.store(&p) {
                    eprintln!("{e}")
                }
            }
            // Without a watcher a successfully built tray can still be invisible.
            let watcher = c.tray
                && std::process::Command::new("/usr/bin/gdbus")
                    .args([
                        "call",
                        "--session",
                        "--dest",
                        "org.freedesktop.DBus",
                        "--object-path",
                        "/org/freedesktop/DBus",
                        "--method",
                        "org.freedesktop.DBus.NameHasOwner",
                        "org.kde.StatusNotifierWatcher",
                    ])
                    .output()
                    .is_ok_and(|o| o.status.success() && o.stdout.starts_with(b"(true,"));
            if watcher && tray(app).is_ok() {
                hide = c.minimized && std::env::args_os().any(|a| a == "--login");
                let window = app.get_webview_window("main").unwrap();
                let copy = window.clone();
                window.on_window_event(move |event| {
                    if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                        if copy.hide().is_ok() {
                            api.prevent_close()
                        }
                    }
                });
            }
        }
    }
    if !hide {
        show(app)
    }
}
