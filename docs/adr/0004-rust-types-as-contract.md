# ADR 0004: Rust types are the IPC contract

- Status: accepted
- Date: 2026-12-07 (from the architecture concept, decision D4)

## Context

UI and backend must not drift; hand-written IPC types are a source of bugs.

## Decision

`tauri-specta` generates `apps/desktop/src/ipc/bindings.ts` (types, commands, events, typed mocks).

## Consequences

`scripts/check-bindings.sh` fails CI on stale bindings. specta is pre-1.0 (rc), pinned exactly.
