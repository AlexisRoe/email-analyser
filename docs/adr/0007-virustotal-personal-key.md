# ADR 0007: VirusTotal with each user's personal key

- Status: accepted
- Date: 2026-12-07 (from the architecture concept, decision D7)

## Context

Every indicator queried becomes part of VirusTotal's public dataset.

## Decision

Only attachment hashes and registered domains are looked up automatically once a key is set; full URLs and uploads only per user action after a warning.

## Consequences

`reputation::AutoIndicator` cannot represent URLs or files; warning text in `apps/desktop/src/lib/notices.ts` (shown by `SecurityNotice`).
