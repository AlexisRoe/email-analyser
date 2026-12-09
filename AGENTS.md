# AGENTS.md

Local-first email analyser: Tauri 2 app, React UI (`apps/desktop/src`), pure-Rust backend
(`apps/desktop/src-tauri` + `crates/`). Every email byte is **hostile input**. Security by design.

Be extremely concise. Sacrifice grammar for the sake of concision.

## Architecture[`concept/`](concept/), threat model: [`docs/security/threat-model.md`](docs/security/threat-model.md),
decisions: [`docs/adr/`](docs/adr/). Folder-specific rules: [`apps/desktop/AGENTS.md`](apps/desktop/AGENTS.md),
[`apps/desktop/src-tauri/AGENTS.md`](apps/desktop/src-tauri/AGENTS.md), [`crates/AGENTS.md`](crates/AGENTS.md).

## Trust zones

| Zone             | Path                                                                | May do                                                     |
| ---------------- | ------------------------------------------------------------------- | ---------------------------------------------------------- |
| untrusted UI     | `apps/desktop/src/`                                                 | render; reach the backend only via `src/ipc/`              |
| trusted broker   | `apps/desktop/src-tauri/`                                           | own commands, capabilities, CSP, secrets, storage, network |
| sandboxed engine | `crates/engine/`                                                    | `analyse(bytes, &Limits) -> Report`, pure, synchronous     |
| app-core I/O     | `crates/{sources,auth-checks,reputation,siem,store,secrets,egress}` | I/O on behalf of the core                                  |

## Commands (`just` lists all)

- `just setup` once; `just doctor` to diagnose the toolchain (pins: `mise.toml`, `rust-toolchain.toml`).
- `just check`: everything CI checks; must pass before push (pre-push hook).
- `just test` (Rust + UI), `just engine-test` + `cargo insta review`, `just e2e`, `just coverage`.
- `just bindings` after changing any command, event or report type.
- `just dev` full app; `just ui` UI in a browser with mocked IPC.
- `just ui-add <component>…`: add shadcn/ui components with the pinned CLI → [ui-components.md](docs/agents/ui-components.md).
- Single test: `cargo nextest run --locked -p <crate> <filter>`; `cd apps/desktop && pnpm exec vitest run <pattern>`.

## Hard rules (enforcer in brackets)

1. `apps/desktop/src/ipc/bindings.ts` is generated; never edit it. Change Rust, run `just bindings`, commit both. [`just check-bindings`]
2. Only `apps/desktop/src/ipc/` imports `@tauri-apps/api`. [Biome `noRestrictedImports`]
3. `crates/engine` has no network, fs, async-runtime, keychain or workspace-crate deps. [`crates/engine/deny.toml`, `just check-engine-deps`]
4. New IPC command: denied until listed in `build.rs`, granted in `capabilities/main.json`, allowed in `isolation/index.js`. [Tauri ACL, isolation hook] → [ipc-command.md](docs/agents/ipc-command.md)
5. No `unsafe`; no `unwrap`/`expect`/`panic!`/indexing/`println!` outside tests. [`unsafe_code = "forbid"`, clippy `-D warnings`]
6. Dependencies: exact pins; npm versions < 7 days refused; Rust: `just deny` + `just vet`; justify each in the PR. [`pnpm-workspace.yaml`, cargo-deny, cargo-vet, `just unused-deps`]
7. Never read real emails or unpack `testdata/malicious/`. [`.claude/settings.json` deny; review only]
8. No secrets in code, logs or commits. [gitleaks]
9. No `--no-verify`, force-push or push to `main`. [`.claude/settings.json` deny]

Read [security-checklist.md](docs/agents/security-checklist.md) before touching input handling, IPC, deps or CI.

## Workflow

- Branch from `main`; Conventional Commits `type(scope): subject` ≤ 72 chars (`committed.toml`); rebase, no merge commits.
- Each task: commit, push, PR with its own release (version bump, `CHANGELOG.md`, `docs/releases/vX.Y.Z.md`). The user merges.
- After every push: watch the PR checks until green and fix failures (`gh pr checks <n> --watch`) → [pull-requests.md](docs/agents/pull-requests.md#after-pushing-watch-the-pipelines).
- After merge: push signed tag; the `release` workflow publishes the GitHub release.
- Security-relevant decision → ADR in `docs/adr/` (template `0000-template.md`).

## Guides (`docs/agents/`, read when relevant)

| Guide                                                      | When                                   |
| ---------------------------------------------------------- | -------------------------------------- |
| [security-checklist.md](docs/agents/security-checklist.md) | input, IPC, storage, network, deps, CI |
| [ipc-command.md](docs/agents/ipc-command.md)               | adding or changing an IPC command      |
| [frontend.md](docs/agents/frontend.md)                     | React code in `apps/desktop/src`       |
| [ui-components.md](docs/agents/ui-components.md)           | shadcn/ui components, styling          |
| [rust.md](docs/agents/rust.md)                             | Rust crates and the core               |
| [testing.md](docs/agents/testing.md)                       | writing tests, coverage                |
| [documentation.md](docs/agents/documentation.md)           | doc comments                           |
| [pull-requests.md](docs/agents/pull-requests.md)           | opening a PR                           |
| [releases.md](docs/agents/releases.md)                     | version bump, tag, release             |
