# crates

General rules: [root AGENTS.md](../AGENTS.md). Rust conventions: [rust.md](../docs/agents/rust.md).

## Crate map

| Crate         | Zone      | Purpose                                         | Intended I/O deps (not enforced yet)  |
| ------------- | --------- | ----------------------------------------------- | ------------------------------------- |
| `engine`      | sandboxed | parse, sanitise, links, attachments → `Report`  | pure crates only (`engine/deny.toml`) |
| `sources`     | app core  | `.eml`, Gmail, Graph; OAuth 2.0 + PKCE          | `egress`, `secrets`                   |
| `auth-checks` | app core  | DKIM/SPF/DMARC/ARC at import                    | `egress`                              |
| `reputation`  | app core  | VirusTotal v3, rate limit, cache                | `egress`, `secrets`                   |
| `siem`        | app core  | ECS/CEF export, retry queue                     | `egress`                              |
| `store`       | app core  | SQLCipher DB, migrations, retention, GDPR export | `secrets`                            |
| `secrets`     | app core  | OS keychain (tokens, API keys, DB key)          | –                                     |
| `egress`      | app core  | single egress: allowlist, rustls, DoH           | –                                     |

App-core crates are stubs. When first used, add `name = { path = "crates/name" }` to root `[workspace.dependencies]` (unused entry fails lint).

## engine

- One entry: `engine::analyse(bytes, &Limits) -> Result<Report, EngineError>`. Pure, sync, no I/O ([ADR 0003](../docs/adr/0003-engine-without-io.md)).
- Enforce `Limits` (size, depth, counts); malformed input → `EngineError`, never panic.
- `report.rs` types are the UI contract + SIEM source: run `just bindings` after changes.
- Parser change = unit test + insta snapshot (`testdata/benign/`) + `just fuzz`. Coverage target 90 %.
- `testdata/malicious/`: never read or unpack.

## App core

- Network only via `egress` (allowlist); secrets only via `secrets`; storage only via `store` (retention constants in `store/src/retention.rs`).
- Errors `thiserror`, logs `tracing` (never log email content or secrets).
