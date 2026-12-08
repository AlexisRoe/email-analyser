# ADR 0001: Tauri 2 as the app shell

- Status: accepted
- Date: 2026-12-07 (from the architecture concept, decision D1)

## Context

One shell for Windows, macOS, Linux and iPadOS with small binaries and a capability-based permission model for every IPC command.

## Decision

Use Tauri 2 (Rust core + system webview) with the Isolation pattern, a strict CSP and per-window capability files.

## Consequences

`apps/desktop/src-tauri/tauri.conf.json`, `capabilities/`, `isolation/`. WebKitGTK quirks on Linux are covered by CI on Linux.
