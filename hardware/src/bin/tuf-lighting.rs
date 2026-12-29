#[path = "../cli.rs"]
mod cli;

fn main() {
    cli::run(tuf_hardware::execute_temporary)
}
