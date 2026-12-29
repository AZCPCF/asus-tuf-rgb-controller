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

#[test]
fn temporary_binary_rejects_mixed_requests_before_detection() {
    // Invalid brightness also ensures this fixture can never write on real hardware.
    let output = Command::new(env!("CARGO_BIN_EXE_tuf-lighting"))
        .arg(r#"{"apply":{"brightness":255,"behavior":[true,false,false,true]}}"#)
        .output()
        .unwrap();
    let result: Result<(), String> = serde_json::from_slice(&output.stdout).unwrap();
    assert!(!output.status.success());
    assert_eq!(
        result.unwrap_err(),
        "Only temporary color and brightness are allowed"
    );
}
