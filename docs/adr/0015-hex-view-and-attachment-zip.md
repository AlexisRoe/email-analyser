# ADR 0015: Hex view rows and password-protected attachment export

- Status: proposed
- Date: 2026-12-09

## Context

Analysts need to look inside attachments and hand samples to other tools. Attachments are hostile:
opening, previewing or writing them unpacked can run code (macros, HTML, executables), and on-access
virus scanners may delete a sample written as-is. The UI is an untrusted zone and must not hold raw
attachment bytes as a file or buffer, nor receive file paths
([data-storage](../../concept/data-storage.md#decisions-on-former-open-points-2026-12-09)).

## Decision

- **Hex view** (`get_hex`): the UI sends `{ id, source: raw_eml | attachment { id }, first_row, rows }`
  with `rows` 1–256 (16 bytes per row, so at most 4 KiB per call). The core returns `HexWindow
  { total_size, rows: HexRow[] }`; each `HexRow` is `{ offset, hex, ascii, highlights }`, already
  formatted: lower-case hex pairs, printable ASCII with `.` for everything else, and byte ranges of
  the file signature (magic bytes). The UI renders them as text, one page at a time, virtualised.
- **Save** (`save_attachment_zip(id, attachment) -> bool`): the core opens the save dialog, writes the
  attachment into an AES-256 zip with the password `infected` (the malware-sharing convention) and
  returns `true`, or `false` if cancelled. The password stops accidental opening and scanner
  quarantine; it is not confidentiality. No path, name or byte goes back to the UI. The attachment is
  never written unzipped, opened or executed.
- Both take ids only (`MessageId`, `AttachmentId` validated on deserialisation), never paths or bytes.

## Consequences

- The UI cannot be tricked into opening a sample: it only ever sees formatted text rows.
- Real hex reads (SQLite incremental blob I/O) and the zip writer land in M3; until then both commands
  return `not_implemented` and demo mode answers from fixtures.
- Enforced by: `commands/investigate.rs` (`MAX_HEX_ROWS`, `ZIP_PASSWORD`), `build.rs`,
  `capabilities/main.json`, `isolation/index.js`; UI in `features/case/HexDialog.tsx`.
