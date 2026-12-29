use std::{path::Path, process::Command, sync::Mutex};
use tuf_hardware::{Operation, Result};
const PK: &str = "/usr/bin/pkexec";
const TEMPORARY: &str = "/usr/libexec/tuf-lighting";
const HELPER: &str = "/usr/libexec/tuf-hardware";
pub fn diagnostic() -> Option<String> {
    for (path, message) in [
        (PK, "PolicyKit unavailable. Install pkexec."),
        (
            TEMPORARY,
            "Install the updated Debian package for temporary lighting.",
        ),
        (HELPER, "Install the Debian package for hardware access."),
        (
            "/usr/share/polkit-1/actions/io.github.azcpcf.tufrgb.policy",
            "Missing PolicyKit action. Reinstall the Debian package.",
        ),
    ] {
        if !Path::new(path).is_file() {
            return Some(message.into());
        }
    }
    None
}
pub fn write(op: Operation) -> Result<()> {
    static BUSY: Mutex<()> = Mutex::new(());
    let _guard = BUSY
        .try_lock()
        .map_err(|_| "Another change is in progress")?;
    if let Some(error) = diagnostic() {
        return Err(error);
    }
    let helper = if op.is_temporary() { TEMPORARY } else { HELPER };
    let output = Command::new(PK)
        .args([
            "--disable-internal-agent",
            helper,
            &serde_json::to_string(&op).map_err(|e| e.to_string())?,
        ])
        .output()
        .map_err(|e| e.to_string())?;
    match output.status.code() {
        Some(126 | 127) => {
            Err("Permission denied or canceled. Check your desktop PolicyKit agent.".into())
        }
        _ => match serde_json::from_slice::<Result<()>>(&output.stdout) {
            Ok(Err(e)) => Err(e),
            Ok(Ok(())) if output.status.success() => Ok(()),
            _ => Err("Hardware helper failed".into()),
        },
    }
}
