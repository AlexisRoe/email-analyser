# src-tauri (trusted broker)

Owns commands, capabilities, CSP, secrets, storage and network. General rules: [root AGENTS.md](../../../AGENTS.md).

- Commands in `src/commands/<feature>.rs`, collected in `src/commands/mod.rs`, registered via `specta_builder()` in `src/lib.rs`.
- **New/changed command: follow [ipc-command.md](../../../docs/agents/ipc-command.md) step by step.** Missing any step = command denied.
- Every IPC payload is untrusted: newtypes, `serde(deny_unknown_fields)`, length/size limits; return `AppError` (`src/error.rs`), never panic.
- Outputs never contain raw message bytes, raw HTML, file paths or secrets. Secrets are write-only (see `commands/settings.rs`).
- Call the engine only through `engine::analyse`, inside `spawn_blocking` + `catch_unwind` (not wired yet; required once import lands).
- I/O via app-core crates only: network `egress`, secrets `secrets`, storage `store` ([crates/AGENTS.md](../../../crates/AGENTS.md)).
- `tauri.conf.json` (CSP, Isolation), `capabilities/`, `build.rs`, `../isolation/` are security-critical (CODEOWNERS): justify changes under "Security and risks" in the PR.
- Rust conventions: [rust.md](../../../docs/agents/rust.md).
