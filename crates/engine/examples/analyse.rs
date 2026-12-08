//! `just analyse <file.eml>`: prints the engine report for one file as JSON.
//! File access happens here, in the example binary, never in the engine library itself.
#![allow(clippy::print_stdout, clippy::print_stderr)]

use std::process::ExitCode;

fn main() -> ExitCode {
    // Only argv[1] (the input file) is read, never argv[0]; the read below is size-capped.
    // nosemgrep: rust.lang.security.args-os.args-os
    let Some(path) = std::env::args_os().nth(1) else {
        eprintln!("usage: analyse <file.eml>");
        return ExitCode::from(2);
    };
    let limits = engine::Limits::default();
    let bytes = match std::fs::metadata(&path) {
        Ok(meta) if meta.len() > limits.max_bytes as u64 => {
            eprintln!("file exceeds {} bytes", limits.max_bytes);
            return ExitCode::FAILURE;
        }
        Ok(_) => match std::fs::read(&path) {
            Ok(bytes) => bytes,
            Err(err) => {
                eprintln!("cannot read file: {err}");
                return ExitCode::FAILURE;
            }
        },
        Err(err) => {
            eprintln!("cannot read file: {err}");
            return ExitCode::FAILURE;
        }
    };
    match engine::analyse(&bytes, &limits) {
        Ok(report) => match serde_json::to_string_pretty(&report) {
            Ok(json) => {
                println!("{json}");
                ExitCode::SUCCESS
            }
            Err(err) => {
                eprintln!("cannot serialise report: {err}");
                ExitCode::FAILURE
            }
        },
        Err(err) => {
            eprintln!("analysis failed: {err}");
            ExitCode::FAILURE
        }
    }
}
