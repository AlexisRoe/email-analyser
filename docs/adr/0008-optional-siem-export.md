# ADR 0008: Optional SIEM export

- Status: accepted
- Date: 2026-12-07 (from the architecture concept, decision D8)

## Context

Security-minded users want results in their own SIEM without leaking personal data.

## Decision

Off by default; ECS events via file, syslog-TLS or HTTPS; addresses and subject excluded by default.

## Consequences

`siem::PersonalData::default() == Excluded` (tested); egress only via the allowlist.
