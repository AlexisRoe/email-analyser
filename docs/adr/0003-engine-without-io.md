# ADR 0003: Analysis engine crate without I/O

- Status: accepted
- Date: 2026-12-07 (from the architecture concept, decision D3)

## Context

Code that touches attacker-controlled bytes must not be able to open files, sockets or the keychain.

## Decision

`crates/engine` exposes `analyse(bytes, limits) -> Report` only and depends on no network, file-system, async-runtime or workspace crates.

## Consequences

Enforced by `crates/engine/deny.toml` and `scripts/check-engine-deps.sh` in `just check` and CI.
