# ADR 0013: Single SQLCipher database for all stored data

- Status: accepted
- Date: 2026-12-09

## Context

The app stores third parties' personal data and potentially malicious attachments. Loose files beside a database would sit unencrypted, be indexed by OS search, antivirus and backup tools, and make erasure non-atomic. Hostile filenames add path-handling risk.

## Decision

One SQLCipher database (`crates/store`) holds metadata, raw messages, attachments, parsed documents, reports, caches, settings and the SIEM queue. Blobs are rows in a separate table. Secrets stay in the OS keychain, logs in rotating files. Messages are deduplicated by SHA-256 of the raw bytes, never by `Message-ID`. Schemas: [concept/data-storage.md](../../concept/data-storage.md).

## Consequences

- One key, one `secure_delete` setting, erasure and retention via `DELETE` and `ON DELETE CASCADE`.
- DB grows with attachments (each ≤ 50 MB); weekly `VACUUM` reclaims space.
- Hex view: backend renders size-capped byte rows (no raw bytes in the UI); danger mode is session-only ([ADR 0014](0014-danger-mode-remote-images.md)).
- Enforced by: `crates/store` as the only DB access, `SecretId::DatabaseKey`, migrations tests.
