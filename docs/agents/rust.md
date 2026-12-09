# Rust guide (`crates/`, `apps/desktop/src-tauri/`)

## Errors and panics

- Library errors: one `thiserror` enum per crate, variants describe *what* failed, not the internals.
- `unwrap`/`expect`/`panic!`/indexing/slicing are linted (`Cargo.toml` `[workspace.lints]`, clippy `-D warnings`).
  Use `?`, `.get()`, `.checked_*`, `let … else`. Tests may unwrap (`clippy.toml`).
- `#[allow(clippy::…)]` only with a comment saying why it can't fail (see `src-tauri/build.rs`).
- `unsafe_code = "forbid"`: no exceptions.

## Hostile input

- Every size, depth and count is bounded (`engine::Limits`); exceeding it returns an error.
- No recursion over attacker-controlled depth without a limit.
- Treat decoded text as untrusted: never build paths, URLs, SQL or shell commands from it.

## Logging

- `tracing` only (`print_stdout`/`print_stderr` linted). Structured fields, no format-string payloads.
- Never log email bodies, addresses, subjects, tokens or keys; log IDs and sizes.

## Engine changes

1. Unit test for the change, including malformed and limit-exceeding input.
2. Snapshot over `testdata/benign/` (`just engine-test`, then `cargo insta review`).
3. `just fuzz` (nightly workspace in `crates/engine/fuzz/`) for parser changes; note duration in the PR.
4. `report.rs` changed → `just bindings`.
5. `just check-engine-deps` stays green ([ADR 0003](../adr/0003-engine-without-io.md)).

## Dependencies

- Exact pin `=x.y.z` in root `[workspace.dependencies]`; crates use `name.workspace = true`.
- `just deny`, `just vet` (`cargo vet certify` or trusted import), `just unused-deps`.
- Macro/derive-only crates: `[package.metadata.cargo-machete] ignored` with reason.
- Details: [dev-setup.md#adding-dependencies](../dev-setup.md#adding-dependencies).

## Async and I/O (app core only)

- Engine is sync and pure. The core must run it via `spawn_blocking` inside `catch_unwind` (not wired yet).
- Network only through `egress` (host allowlist, rustls). No other crate opens sockets.
- Timeouts on every network call; rate limits for VirusTotal (`reputation`).
