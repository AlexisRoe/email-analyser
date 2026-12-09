# crates

## engine (sandboxed zone)

- One public entry: `engine::analyse(bytes, &Limits) -> Result<Report, EngineError>`. Pure and synchronous: no files, sockets, async runtime, keychain, or other workspace crates (`just check-engine-deps`). Anything needing I/O (DNS for DKIM/SPF, VirusTotal, storage) belongs in an app-core crate.
- Modules: `parse/` (mail-parser behind size/depth limits), `sanitize/` (ammonia allowlist), `links/` (look-alike domains, registered domain), `attachments/` (type sniffing, hashing, YARA-X rules from `rules/`). `report.rs` types derive `serde` + `specta` and are the UI contract and SIEM source, so run `just bindings` after changing them.
- Every limit violation or malformed input returns an `EngineError`; the core still wraps the call in `catch_unwind` as a last resort.
- Tests: insta snapshots over `testdata/benign/` in `tests/snapshot.rs` (`cargo insta review`); fuzz targets in `fuzz/` (separate nightly workspace, `just fuzz`). Coverage floor is stricter here (`justfile`, target 90 %).
- `testdata/malicious/` holds defanged samples in encrypted archives; reading it is denied in `.claude/settings.json`.

## App-core crates

`sources`, `auth-checks`, `reputation`, `siem`, `store`, `secrets`, `egress` are stubs nobody depends on yet. When the first crate uses one, add `name = { path = "crates/name" }` to root `[workspace.dependencies]` (an unused entry trips the lint). Outbound network goes through `egress`'s host allowlist; secrets only through `secrets` (OS keychain).
