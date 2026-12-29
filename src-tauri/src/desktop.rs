use crate::{path, Config, Result};
use tauri::{menu::MenuBuilder, tray::TrayIconBuilder, AppHandle, Manager};
use tauri_plugin_autostart::ManagerExt;

use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::{WebviewWindow, WebviewWindowBuilder};
use tuf_hardware::Color;

// Keep only the editor draft in memory while the WebKit view is gone.
#[derive(Serialize, Deserialize)]
pub struct Draft {
    page: u8,
    color: Color,
    brightness: Option<u8>,
    behavior: Option<[bool; 4]>,
    editing: Option<String>,
}
#[derive(Default, Serialize)]
pub struct Resume {
    draft: Option<Draft>,
    destination: Option<u8>,
}
pub type Session = Mutex<Resume>;

#[tauri::command]
pub fn park(window: WebviewWindow, draft: Draft) -> Result<()> {
    if window.app_handle().tray_by_id("keyboard").is_none() {
        return Err("System tray unavailable".into());
    }
    window.state::<Session>().lock().unwrap().draft = Some(draft);
    window.destroy().map_err(|e| e.to_string())
}

pub fn show(app: &AppHandle, action: &str) -> tauri::Result<()> {
    if let Some(window) = app.get_webview_window("main") {
        window.show()?;
        window.unminimize()?;
        window.set_focus()?;
        match action {
            "profiles" => window.eval("window.dispatchEvent(new Event('profiles'))")?,
            "status" => window.eval("window.dispatchEvent(new Event('status'))")?,
            _ => {}
        }
    } else {
        // A newly created window cannot receive JS events until React mounts.
        app.state::<Session>().lock().unwrap().destination = match action {
            "profiles" => Some(2),
            "status" => Some(0),
            _ => None,
        };
        WebviewWindowBuilder::from_config(app, &app.config().app.windows[0])?.build()?;
    }
    Ok(())
}

pub fn window_event(window: &tauri::Window, event: &tauri::WindowEvent) {
    if let tauri::WindowEvent::CloseRequested { api, .. } = event {
        if window.app_handle().tray_by_id("keyboard").is_some() {
            if let Some(view) = window.get_webview_window("main") {
                // Hide immediately. A busy editor or open dialog stays intact.
                if view.hide().is_ok() {
                    api.prevent_close();
                    let _ = view.eval("window.dispatchEvent(new Event('park'))");
                }
            }
        }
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
            if let Err(e) = show(app, event.id().as_ref()) {
                eprintln!("Open failed: {e}")
            }
        })
        .build(app)?;
    Ok(())
}
pub fn start(app: &AppHandle) -> tauri::Result<()> {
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
            }
        }
    }
    if !hide {
        show(app, "open")?;
    }
    Ok(())
}
