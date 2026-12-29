#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod config;
mod desktop;
mod permissions;
use config::Config;
use tauri::AppHandle;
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
use tauri::Manager;
use tuf_hardware::{Color, Lighting, Operation, Result};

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
    Ok(
        serde_json::json!({"config":desktop::settings(&app)?,"tray":app.tray_by_id("keyboard").is_some(),"device":tuf_hardware::detect(),"problem":permissions::diagnostic(),"version":env!("CARGO_PKG_VERSION")}),
    )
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
            desktop::show(app)
        }))
        .plugin(
            tauri_plugin_autostart::Builder::new()
                .app_name("tuf-rgb-controller")
                .arg("--login")
                .build(),
        )
        .setup(|app| {
            desktop::start(app.handle());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![snapshot, save, apply, firmware])
        .run(tauri::generate_context!())
        .expect("Desktop startup failed")
}
