fn main() {
    let args: Vec<_> = std::env::args_os().skip(1).collect();
    let result = match &args[..] {
        [arg] => arg
            .to_str()
            .ok_or("Invalid UTF-8".into())
            .and_then(tuf_hardware::execute),
        _ => Err("Expected one lighting request".to_owned()),
    };
    println!("{}", serde_json::to_string(&result).unwrap());
    if result.is_err() {
        std::process::exit(1)
    }
}
