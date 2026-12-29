use std::process::Command;

#[test]
fn rejects_malformed_cli_before_writes() {
    for arg in [
        "/tmp/brightness",
        r#"{"apply":{"brightness":256}}"#,
        r#"{"unknown":0}"#,
    ] {
        let output = Command::new(env!("CARGO_BIN_EXE_tuf-hardware"))
            .arg(arg)
            .output()
            .unwrap();
        assert!(!output.status.success());
        let result: Result<(), String> = serde_json::from_slice(&output.stdout).unwrap();
        assert!(result.is_err());
    }
}
