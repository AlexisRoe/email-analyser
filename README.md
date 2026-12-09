# email-analyser

A local-first, Rust-based email analyser for `.eml` files (raw MIME), Gmail and Microsoft 365.
Tauri 2 app with a React UI and a pure-Rust backend for Windows, macOS, Linux and iPadOS.
Emails are treated as hostile input throughout.

> **Status:** scaffold. The structure, tooling and security controls are in place;
> the analysis, storage and integrations are stubs.

## Quick start (developers)

```bash
bash scripts/first-setup.sh  # checks every tool, lists fixes, offers to run them, then verifies
just dev                     # run the app
just check                   # everything CI checks
```

See [`docs/dev-setup.md`](docs/dev-setup.md). End users: [`docs/BUILDING.md`](docs/BUILDING.md).

## Layout

| Path | Trust zone | What |
| --- | --- | --- |
| `apps/desktop/src/` | untrusted | React UI; shows hostile content only in a sandboxed iframe |
| `apps/desktop/src-tauri/` | trusted broker | app core: commands, capabilities, CSP |
| `crates/engine/` | sandboxed | analysis: bytes in, report out; no network, files or async runtime |
| `crates/{sources,auth-checks,reputation,siem,store,secrets,egress}/` | app core | I/O, secrets, storage |

Architecture: [`concept/`](concept/), decisions: [`docs/adr/`](docs/adr/),
threat model: [`docs/security/threat-model.md`](docs/security/threat-model.md),
security policy: [`SECURITY.md`](SECURITY.md), changes: [`CHANGELOG.md`](CHANGELOG.md).
Coding agents: [`AGENTS.md`](AGENTS.md) (Claude Code: `CLAUDE.md`), guides in [`docs/agents/`](docs/agents/).
