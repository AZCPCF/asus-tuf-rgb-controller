#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod config;
mod desktop;
mod permissions;
use config::Config;
use tauri::{AppHandle, Manager};
use tuf_hardware::{Color, Lighting, Operation, Result};

fn path(app: &AppHandle) -> Result<std::path::PathBuf> {
    Ok(app
        .path()
        .app_config_dir()
        .map_err(|e| e.to_string())?
        .join("settings.json"))
}
#[tauri::command]
fn save(app: AppHandle, mut config: Config) -> Result<Config> {
    let previous = desktop::settings(&app)?;
    let changed = config.login != previous.login;
    if changed {
        desktop::login(&app, config.login)?
    }
    if let Err(e) = config.store(&path(&app)?) {
        if changed {
            let _ = desktop::login(&app, previous.login);
        }
        return Err(e);
    }
    Ok(config)
}

#[tauri::command]
async fn apply(lighting: Lighting) -> Result<()> {
    tauri::async_runtime::spawn_blocking(move || permissions::write(Operation::Apply(lighting)))
        .await
        .map_err(|e| e.to_string())?
}
#[tauri::command]
async fn firmware(color: Color) -> Result<()> {
    tauri::async_runtime::spawn_blocking(move || permissions::write(Operation::Firmware(color)))
        .await
        .map_err(|e| e.to_string())?
}
#[tauri::command]
fn snapshot(app: AppHandle) -> Result<serde_json::Value> {
    let config = desktop::settings(&app)?;
    let resume = std::mem::take(&mut *app.state::<desktop::Session>().lock().unwrap());
    Ok(serde_json::json!({
        "config": config,
        "resume": resume,
        "tray": app.tray_by_id("keyboard").is_some(),
        "device": tuf_hardware::detect(),
        "problem": permissions::diagnostic(),
        "version": env!("CARGO_PKG_VERSION")
    }))
}
fn main() {
    if std::fs::read_to_string("/proc/self/status")
        .expect("Linux process status")
        .lines()
        .find(|x| x.starts_with("Uid:"))
        .is_none_or(|x| x.split_whitespace().skip(1).any(|s| s == "0"))
    {
        eprintln!("Run the desktop as a normal user.");
        std::process::exit(1)
    }
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            let handle = app.clone();
            let _ = app.run_on_main_thread(move || {
                if let Err(e) = desktop::show(&handle, "open") {
                    eprintln!("Open failed: {e}")
                }
            });
        }))
        .plugin(
            tauri_plugin_autostart::Builder::new()
                .app_name("tuf-rgb-controller")
                .arg("--login")
                .build(),
        )
        .manage(desktop::Session::default())
        .on_window_event(desktop::window_event)
        .setup(|app| {
            desktop::start(app.handle())?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            snapshot,
            save,
            apply,
            firmware,
            desktop::park
        ])
        .build(tauri::generate_context!())
        .expect("Desktop startup failed")
        .run(|app, event| {
            if let tauri::RunEvent::ExitRequested {
                code: None, api, ..
            } = event
            {
                if app.tray_by_id("keyboard").is_some() {
                    api.prevent_exit()
                }
            }
        })
}
