# ADR 0005: Mail sources in v1

- Status: accepted
- Date: 2026-12-07 (from the architecture concept, decision D5)

## Context

Users need offline files and the two big providers without storing passwords.

## Decision

`.eml` import, Gmail API and Microsoft Graph with read-only OAuth scopes and PKCE; no IMAP. Each user registers their own OAuth app.

## Consequences

`sources::Provider::scopes` (tested read-only). Gmail testing-mode tokens expire after 7 days.
