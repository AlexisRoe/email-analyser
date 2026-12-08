//! `just bindings`: writes the generated TypeScript bindings to `apps/desktop/src/ipc/bindings.ts`.
//! CI regenerates them and fails if the committed file differs (`scripts/check-bindings.sh`).
#![forbid(unsafe_code)]
#![allow(clippy::print_stderr)]

use std::process::ExitCode;

fn main() -> ExitCode {
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/ipc/bindings.ts");
    match email_analyser_app_lib::export_bindings(&path) {
        Ok(()) => ExitCode::SUCCESS,
        Err(err) => {
            eprintln!("failed to export bindings: {err}");
            ExitCode::FAILURE
        }
    }
}
