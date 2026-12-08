# ADR 0002: All backend logic in Rust

- Status: accepted
- Date: 2026-12-07 (from the architecture concept, decision D2)

## Context

Hostile input needs memory-safe, fast parsers; iPadOS cannot embed an interpreter.

## Decision

No Python or other embedded runtime. Mature crates: mail-parser, mail-auth, ammonia, yara-x.

## Consequences

`#![forbid(unsafe_code)]` and workspace lints in `Cargo.toml`.
