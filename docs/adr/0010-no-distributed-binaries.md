# ADR 0010: No distributed binaries

- Status: accepted
- Date: 2026-12-07 (from the architecture concept, decision D10)

## Context

Avoid app-store review and signing keys to protect; users run code they can inspect.

## Decision

Releases are signed tags with source archive, SBOMs and checksums; users build with `just build`.

## Consequences

Build scripts verify tag signature, clean tree and toolchain pins (`scripts/preflight.sh`).
