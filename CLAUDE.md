# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Local-first email analyser: a Tauri 2 app with a React UI (`apps/desktop/src`) and a pure-Rust backend (`apps/desktop/src-tauri` + `crates/`). Every email byte is **hostile input**; the design is built around that. The project is built with security-by-design in mind.

Be extremely concise. Sacrifice grammar for the sake of concision.

## Commands

All tasks go through `just` (`just` lists them). Toolchains are pinned in `mise.toml` and `rust-toolchain.toml`.

- `just check`: everything CI checks (Biome, tsc, rustfmt, clippy `-D warnings`, cargo-deny, unused deps, engine dep tree, bindings freshness, gitleaks). Also the pre-push hook.
- `just test` = `just test-rust` (nextest, workspace) + `just test-ui` (Vitest).
- `just dev`: full app. `just ui`: UI only in a browser with mocked IPC (no Rust build).
- `just engine-test`, then `cargo insta review` for changed snapshots.
- `just analyse <file.eml>`: print the engine report as JSON.
- `just bindings`: regenerate `apps/desktop/src/ipc/bindings.ts` after changing any command, event or report type.
- `just coverage`: thresholds live in the `justfile` and `apps/desktop/vitest.config.ts`; raise them as coverage grows, never lower them.

Single tests:
- Rust: `cargo nextest run --locked -p <crate> <name-filter>` (crates: `engine`, `email-analyser-app`, …).
- UI: `cd apps/desktop && pnpm exec vitest run <path-or-pattern>`; e2e: `pnpm exec playwright test <file>`.

## Architecture: trust zones

Folders map to trust zones; the path tells you which boundary a change touches.

| Zone                | Path                                                                | May do                                                     |
| ------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------- |
| untrusted UI        | `apps/desktop/src/`                                                 | render; reach the backend only via `src/ipc/`              |
| trusted broker      | `apps/desktop/src-tauri/`                                           | own commands, capabilities, CSP, secrets, storage, network |
| sandboxed engine    | `crates/engine/`                                                    | `analyse(bytes, &Limits) -> Report`, pure, synchronous     |
| app-core I/O crates | `crates/{sources,auth-checks,reputation,siem,store,secrets,egress}` | I/O on behalf of the core                                  |

## Enforced rules

1. `bindings.ts` is generated from Rust (`tauri-specta`); Rust types are the contract. Edit Rust, run `just bindings`, commit both.
2. Only `apps/desktop/src/ipc/` imports `@tauri-apps/api` (Biome `noRestrictedImports`).
3. `crates/engine` has no network, fs, async-runtime, keychain or workspace-crate dependencies (`crates/engine/deny.toml`, `scripts/check-engine-deps.sh`).
4. A new IPC command is denied until it is in `src-tauri/build.rs` `COMMANDS`, granted in `src-tauri/capabilities/main.json`, and allowed in `isolation/index.js`.
5. `unsafe` is forbidden; `unwrap`/`expect`/`panic`/indexing are linted outside tests (handle hostile input with `Result`).

## Dependencies

Exact pins only. Rust: `=x.y.z` in root `[workspace.dependencies]`, then `just deny` and `just vet`. npm: `pnpm add <pkg>@<exact>` in `apps/desktop`; versions younger than 7 days are refused (`minimumReleaseAge`). A crate used only via macros/derives goes in that crate's `[package.metadata.cargo-machete] ignored` with a reason. Details: `docs/dev-setup.md#adding-dependencies`.

## Commits and PRs

- Conventional Commits, checked by `committed` (`committed.toml` lists allowed types and scopes): `type(scope): imperative lower-case subject`, ≤72 chars. No merge commits; rebase on `main`.
- Security-relevant choices get an ADR in `docs/adr/` (template `0000-template.md`). Releases need a `docs/releases/vX.Y.Z.md` and a `CHANGELOG.md` entry.
- Every feature or user request has to be commit, pushed and put into a PR after finishing the task. If not otherwise instructed, the PR is merged by the user
- Prepare a new release with each PR
- After the PR is merged, push Github tag and create a Github release document for this version
