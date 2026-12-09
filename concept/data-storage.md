# Data storage and schemas

Companion to the [architecture concept](<Email Analyser – Architecture & Repository Design.md>); decision in [ADR 0013](../docs/adr/0013-single-sqlcipher-database.md). Owner: `crates/store` (app core). The engine never touches storage: it returns typed values, the core persists them.

## Decision

**One SQLCipher database holds everything the app stores**: metadata, raw messages, extracted blobs, parsed documents, reports, caches, settings, SIEM queue. No loose files next to it.

| Option                                   | Verdict | Why                                                                                                                                                       |
| ---------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SQLCipher DB with blobs in it            | **Yes** | One key, one encryption layer, `secure_delete`, atomic delete via `ON DELETE CASCADE`, retention sweep in SQL, no path handling for hostile filenames.     |
| DB for metadata + plain files for blobs  | No      | Attachments (potential malware) and raw mail sit unencrypted on disk, indexed by OS search/AV/backup; needs a second encryption scheme; delete is not atomic. |
| Plain SQLite / JSON files                | No      | Violates "data at rest" control in the threat model.                                                                                                      |

- Path: `<app data dir>/email-analyser.db`. Key: random 256-bit, in the keychain (`SecretId::DatabaseKey`), never in the DB or UI.
- Pragmas on open: `cipher_memory_security=ON`, `secure_delete=ON`, `foreign_keys=ON`, `journal_mode=WAL`, `trusted_schema=OFF`. Sweep ends with `wal_checkpoint(TRUNCATE)`; weekly `VACUUM`.
- Large blobs (≤ 50 MB each, import cap) live in their own table so list/detail queries never load them; the hex view reads byte ranges with SQLite incremental blob I/O.
- Time: ISO-8601 UTC text `YYYY-MM-DDTHH:MM:SSZ` (sortable, sweepable). Ids: UUID v4 text generated in the core. Hashes: raw `BLOB(32)` SHA-256.
- Migrations: forward-only numbered Rust files in `crates/store/src/migrations/`, each in one transaction, version in `PRAGMA user_version`; a DB newer than the app is refused.
- No FTS index in v1 (search = indexed columns + `LIKE`); revisit if needed, an FTS shadow table would hold plaintext copies that `secure_delete` handles poorly.
- Not in the DB: **secrets** (keychain only, see below) and **logs** (rotating files, no content).

## Retention classes

Every row belongs to one class; the sweep (`store::retention::sweep`) deletes by class and age.

| Class                                         | Tables / kinds                                                                   | Default | On expiry                                                        |
| --------------------------------------------- | -------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------- |
| Content (`raw_email`)                         | `blob` kinds `raw_eml`, `attachment`, `inline`, `body_plain`, `body_html`; `parsed_document` | 30 d    | Rows deleted; `message.content_purged_at` set; report stays      |
| Reports and metadata (`reports`)              | `message`, `report_revision`, `auth_result`, `indicator`, `message_note`, `message_label` | 180 d   | Message deleted entirely (cascade)                               |
| Sanitised body cache                          | `blob` kind `body_html_safe`                                                     | 7 d     | Deleted; recreated from raw on demand                            |
| Reputation cache                              | `reputation_cache`                                                               | 24 h    | Row deleted                                                      |
| SIEM queue                                    | `siem_queue`                                                                     | 7 d     | Rows deleted, count logged                                       |
| Settings / integrations                       | `setting`, `integration`                                                         | –       | Only by user ("delete all data", disconnect)                     |

Bodies and headers are personal data of third parties, so they count as content and expire with the raw message, not with the report.

## Schema (v1)

```sql
-- One row per distinct message (identity = SHA-256 of the raw bytes).
CREATE TABLE message (
  id                 TEXT PRIMARY KEY,                    -- uuid v4, created at import
  sha256             BLOB NOT NULL UNIQUE,                -- dedupe key; same bytes = same message
  source             TEXT NOT NULL CHECK (source IN ('file','gmail','microsoft')),
  source_ref         TEXT,                                -- provider message id, null for files
  file_name          TEXT,                                -- uploaded name, DISPLAY ONLY (untrusted)
  size_bytes         INTEGER NOT NULL,
  status             TEXT NOT NULL CHECK (status IN ('analysing','done','failed')),
  -- extracted metadata (null = header absent or unparsable)
  subject            TEXT,
  from_raw           TEXT,                                -- raw header value
  from_addr          TEXT,                                -- first parsed address, lowercased
  from_domain        TEXT,                                -- registered domain of from_addr
  to_raw             TEXT,
  reply_to_raw       TEXT,
  message_id         TEXT,                                -- raw Message-ID; NOT unique, NOT a dedupe key
  sent_at            TEXT,                                -- Date header, UTC, null if unparsable
  -- app bookkeeping
  uploaded_at        TEXT NOT NULL,
  last_opened_at     TEXT,
  open_count         INTEGER NOT NULL DEFAULT 0,
  content_purged_at  TEXT,                                -- set when raw/parsed content expired
  -- denormalised from the current report revision, for the list view
  verdict            TEXT NOT NULL DEFAULT 'unknown'
                     CHECK (verdict IN ('unknown','clean','suspicious','phishing','malicious')),
  score              INTEGER
) STRICT;
CREATE INDEX message_uploaded ON message (uploaded_at DESC);
CREATE INDEX message_from     ON message (from_addr);
CREATE INDEX message_domain   ON message (from_domain);
CREATE INDEX message_msgid    ON message (message_id);

-- Raw message, attachments, inline (cid) parts, bodies, sanitised cache.
CREATE TABLE blob (
  id          TEXT PRIMARY KEY,                           -- uuid v4; = attachment id in parsed json
  message_id  TEXT NOT NULL REFERENCES message(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN
              ('raw_eml','attachment','inline','body_plain','body_html','body_html_safe')),
  sha256      BLOB NOT NULL,                              -- of content; VirusTotal lookup key
  size_bytes  INTEGER NOT NULL,
  created_at  TEXT NOT NULL,
  data        BLOB NOT NULL
) STRICT;
CREATE INDEX blob_message ON blob (message_id, kind);
CREATE INDEX blob_sha256  ON blob (sha256);
CREATE UNIQUE INDEX blob_one_per_singleton ON blob (message_id, kind)
  WHERE kind IN ('raw_eml','body_plain','body_html','body_html_safe');

-- Typed parse result (engine output), so parsing never repeats. Bodies excluded: see blob.
CREATE TABLE parsed_document (
  message_id     TEXT PRIMARY KEY REFERENCES message(id) ON DELETE CASCADE,
  engine_version TEXT NOT NULL,                           -- re-parse when the parser changes
  created_at     TEXT NOT NULL,
  doc            TEXT NOT NULL CHECK (json_valid(doc))    -- see "Parsed document" below
) STRICT;

-- Extracted indicators, flattened for cross-message search, reputation and SIEM.
CREATE TABLE indicator (
  id          INTEGER PRIMARY KEY,
  message_id  TEXT NOT NULL REFERENCES message(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN ('link','domain','ip','image')),
  value       TEXT NOT NULL,                              -- url / domain / address / image src
  domain      TEXT,                                       -- registered domain, for reputation
  detail      TEXT CHECK (detail IS NULL OR json_valid(detail)) -- link text, ip type, image type...
) STRICT;
CREATE INDEX indicator_message ON indicator (message_id);
CREATE INDEX indicator_lookup  ON indicator (kind, value);

-- One row per analysis run; older revisions kept for "why did the verdict change".
CREATE TABLE report_revision (
  id             INTEGER PRIMARY KEY,
  message_id     TEXT NOT NULL REFERENCES message(id) ON DELETE CASCADE,
  revision       INTEGER NOT NULL,                        -- 1, 2, ...
  reason         TEXT NOT NULL CHECK (reason IN ('import','reanalysis')),
  engine_version TEXT NOT NULL,
  rules_version  INTEGER NOT NULL,
  verdict        TEXT NOT NULL,
  score          INTEGER,
  findings       TEXT NOT NULL CHECK (json_valid(findings)), -- [{code,severity,summary,evidence}]
  created_at     TEXT NOT NULL,
  UNIQUE (message_id, revision)
) STRICT;

-- DKIM / SPF / DMARC / ARC as seen at import time. Never silently recomputed.
CREATE TABLE auth_result (
  id          INTEGER PRIMARY KEY,
  message_id  TEXT NOT NULL REFERENCES message(id) ON DELETE CASCADE,
  mechanism   TEXT NOT NULL CHECK (mechanism IN ('dkim','spf','dmarc','arc')),
  result      TEXT NOT NULL,                              -- pass|fail|softfail|neutral|none|temperror|permerror
  domain      TEXT,                                       -- d= / HELO / From domain
  detail      TEXT CHECK (detail IS NULL OR json_valid(detail)), -- selector, policy, reason
  checked_at  TEXT NOT NULL
) STRICT;
CREATE INDEX auth_message ON auth_result (message_id);

-- VirusTotal results, shared across messages. Contains no message content.
CREATE TABLE reputation_cache (
  kind        TEXT NOT NULL CHECK (kind IN ('file_hash','domain','url')),
  key         TEXT NOT NULL,                              -- hex sha256 / registered domain / url
  result      TEXT NOT NULL CHECK (json_valid(result)),   -- verdict counts, categories
  fetched_at  TEXT NOT NULL,
  PRIMARY KEY (kind, key)
) STRICT;

-- User's own annotations. Notes are user data: deleted with the message, included in the export.
CREATE TABLE message_note (
  message_id  TEXT PRIMARY KEY REFERENCES message(id) ON DELETE CASCADE,
  body        TEXT NOT NULL CHECK (length(body) <= 10000),
  updated_at  TEXT NOT NULL
) STRICT;

CREATE TABLE label (
  id          INTEGER PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (length(name) BETWEEN 1 AND 40),
  color       TEXT NOT NULL DEFAULT 'gray'            -- closed palette name, validated in Rust
) STRICT;

CREATE TABLE message_label (
  message_id  TEXT NOT NULL REFERENCES message(id) ON DELETE CASCADE,
  label_id    INTEGER NOT NULL REFERENCES label(id) ON DELETE CASCADE,
  PRIMARY KEY (message_id, label_id)
) STRICT;
CREATE INDEX message_label_by_label ON message_label (label_id);

-- Connected providers and optional features. Secrets are NOT here.
CREATE TABLE integration (
  id              TEXT PRIMARY KEY CHECK (id IN ('gmail','microsoft','virustotal','siem')),
  state           TEXT NOT NULL CHECK (state IN ('connected','needs_reauth','error')),
  label           TEXT,                                   -- account address or key hint (last 4)
  config          TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(config)), -- client id, endpoint, flags
  connected_at    TEXT NOT NULL,
  last_checked_at TEXT,
  last_error      TEXT                                    -- short code, never provider payloads
) STRICT;

-- Typed key/value settings; closed key set validated in Rust.
CREATE TABLE setting (
  key         TEXT PRIMARY KEY,                           -- 'theme', 'retention.raw_email', ...
  value       TEXT NOT NULL CHECK (json_valid(value)),
  updated_at  TEXT NOT NULL
) STRICT;

-- Undelivered SIEM events (encrypted at rest because it is inside the DB).
CREATE TABLE siem_queue (
  id              INTEGER PRIMARY KEY,
  created_at      TEXT NOT NULL,
  attempts        INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TEXT NOT NULL,
  payload         TEXT NOT NULL CHECK (json_valid(payload))
) STRICT;
```

### Settings keys (v1)

| Key                              | Type / default           | Note                                          |
| -------------------------------- | ------------------------ | --------------------------------------------- |
| `theme`                          | `"light" \| "dark" \| "system"`, `"system"` | UI preference                      |
| `retention.*`                    | see retention table      | one key per row of the privacy table          |
| `auto_lock_minutes`              | int, 15                  |                                               |
| `reputation.auto_hash` / `.auto_domain` | bool, true (once a key is set) | switch off automatic lookups  |
| `siem.*`                         | see SIEM section         | endpoint config; token in keychain            |

## Secrets (answer to "where do tokens live?")

Only in the OS keychain through `crates/secrets` (`SecretId`). The DB stores only that a connection exists: `integration` row with `state`, `connected_at`, `label` (account address; VirusTotal: last four characters). Disconnecting deletes the keychain item and the row. `needs_reauth` is set on `invalid_grant` (Gmail 7-day expiry). v1 allows one account per provider, matching the closed `SecretId` set.

## Parsed document

Produced by the engine (`crates/engine`, serde + specta, `deny_unknown_fields`, generated TS types), stored as JSON in `parsed_document.doc`. `null` means "not present". All names snake_case. Attachment ids equal `blob.id`.

```jsonc
{
  "schema": 1,
  "headers": [ { "name": "Subject", "value": "…", "raw_b64": null } ],   // order and duplicates kept
  "received": [                                                          // hop 0 = closest to recipient
    { "hop": 0, "from": null, "by": null, "via": null, "with": null, "id": null, "for": null,
      "envelope_from": null, "envelope_sender": null,
      "date": null, "date_utc": null, "delay_s": null }
  ],
  "attachments": [
    { "id": "uuid", "sha256": "hex", "size": 0,
      "filename": null,          // as sent; untrusted, never joined into a path
      "safe_filename": null,     // basename for the save dialog, null if none usable
      "detected_type": null,     // from magic bytes (infer); mismatch with content_type is a finding
      "content_type": null, "content_transfer_encoding": null,
      "content_disposition": null, "content_id": null, "charset": null,
      "binary": true }
  ],
  "body": { "has_plain": true, "has_html": true, "charset_plain": null, "charset_html": null },
  "ioc": {
    "links":   [ { "href": "…", "text": "…", "kind": "anchor|form|image|other", "registered_domain": null } ],
    "domains": [ { "domain": "…", "registered_domain": "…", "punycode": false, "sources": ["link","header"] } ],
    "ips":     [ { "value": "…", "type": "ipv4|ipv6", "source": "received|body" } ],
    "images":  [ { "src": "…", "type": "remote|cid|data", "file_type": null, "content_id": null } ]
  }
}
```

Derivations: `message.*` metadata columns and `indicator` rows are written from this document in the same transaction; they can always be rebuilt from it.

## Write paths

| Step                        | Writes (one transaction each)                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| Import (flow step 3)        | `message` (`status=analysing`) + `blob raw_eml`; unique `sha256` makes a re-upload a no-op lookup      |
| Re-upload of known message  | `message.last_opened_at`, `open_count + 1`; no other write                                            |
| Analysis done (steps 5–9)   | `parsed_document`, `blob` (attachments, inline, bodies), `indicator`, `report_revision`, `auth_result`, `message.status/verdict/score` |
| Open                        | `last_opened_at`, `open_count + 1`                                                                    |
| Re-analysis                 | new `report_revision` (`reason=reanalysis`), replaced `parsed_document` + `indicator`; `auth_result` untouched |
| Edit note / labels          | `message_note` upsert / `label`, `message_label`; no change to analysis data                          |
| Delete message              | `DELETE FROM message` → cascade removes every dependent row; `secure_delete` wipes pages              |
| Delete all from sender      | `DELETE FROM message WHERE from_addr = ?`                                                             |
| Disconnect integration      | delete keychain item + `integration` row                                                              |
| Delete all data             | close DB, delete file + keychain key, re-create                                                       |

## Dedupe: why SHA-256, not Message-ID MD5

The concept dedupes by SHA-256 of the raw bytes. A `Message-ID` hash is attacker-controlled and MD5 is collision-prone: a crafted mail carrying a known Message-ID would be treated as "already uploaded" and show the old, possibly benign verdict. `message.message_id` is kept, non-unique and indexed, only to surface "other copies of this Message-ID".

## Decisions on former open points (2026-12-09)

- **Hex view: backend renders rows.** The core returns preformatted rows (`offset`, hex bytes, ASCII, magic-byte highlight ranges) for a requested window, size-capped, for `raw_eml` and attachment blobs only. The UI never holds raw bytes as a file or buffer. Defined in [ADR 0015](../docs/adr/0015-hex-view-and-attachment-zip.md): `get_hex` returns `HexWindow { total_size, rows: HexRow[] }` for ≤ 256 rows of 16 bytes; attachments leave the app only via `save_attachment_zip` (AES zip, password `infected`).
- **Danger mode: session-only, remote images allowed.** Not stored in `setting`; resets on restart and auto-lock. Enabling shows a warning (tracking pixels fire, the analyst's IP is revealed). Images are fetched by the core only through `egress` (allowlist, no cookies, no referrer, size and type caps) and shown as data in the sandboxed iframe; the iframe itself keeps no network access. Decided in [ADR 0014](../docs/adr/0014-danger-mode-remote-images.md) (proposed); it relaxes "remote images blocked" from the threat model.
- **v1 scope:** at most one Gmail and one Microsoft account (closed `SecretId` set stays). Own notes (one per message, ≤ 10 000 chars) and labels (many-to-many) are in v1: tables above.
