# ADR 0009: Local-first and GDPR by design

- Status: accepted
- Date: 2026-12-07 (from the architecture concept, decision D9)

## Context

Emails contain third parties' personal data.

## Decision

Data minimisation and storage limitation as settings with privacy-friendly defaults; nothing leaves the device unless enabled.

## Consequences

`store::retention::Settings::default()`, `docs/privacy/`.
