# Security checklist

Read before designing a feature or changing input handling, IPC, storage, network, dependencies or CI.
Record relevant points in the PR under "Security and risks". Threat model: [threat-model.md](../security/threat-model.md).

## Hostile input

- **Emails and attachments** are attacker-controlled: every byte, header, MIME part, filename, URL, charset.
  Parse only in `crates/engine`, behind `Limits` (size, depth, part count); exceeding → `EngineError`.
- **IPC payloads** are untrusted (the webview may be compromised): newtypes, `deny_unknown_fields`, length
  limits, allowlisted characters; reject, don't repair. Isolation hook caps size and command names.
- **Network responses** (Gmail, Graph, VirusTotal, DNS) are untrusted: validate shape and size.
- **Persisted data** is re-validated on read; the DB is not a trust boundary.
- No string-built paths, URLs, SQL or shell commands from any of the above. Parameterised SQL only.

## Rendering

- Email HTML: engine sanitiser (ammonia allowlist) → `SafeEmailFrame` (empty `sandbox`, inner CSP, DOMPurify).
- Never loosen the iframe sandbox, the app CSP (`tauri.conf.json`) or the Isolation pattern.
- Email strings elsewhere are text only; no `dangerouslySetInnerHTML`, no live links.

## Least privilege

- Capabilities grant only the commands a window needs; no fs, shell, http or opener plugins in the UI.
- Network only via `egress` host allowlist (Gmail, Graph, VirusTotal, configured SIEM). Adding a host = ADR.
- Secrets (OAuth tokens, VT key, DB key) only in the OS keychain via `secrets`; never reach the UI, logs, errors or URLs.

## Privacy (GDPR, [ADR 0009](../adr/0009-local-first-gdpr.md))

- Collect and store only what the feature needs; define retention (`crates/store/src/retention.rs`).
- Data leaving the device (VirusTotal, SIEM) needs explicit user opt-in and the warning text from the concept.
- Update [data-flow.md](../privacy/data-flow.md) when a new flow of personal data appears.
- Logs: IDs and sizes, never content, addresses or subjects.

## Errors

- Fail closed. The UI gets typed `AppError` kinds, never stack traces, paths or raw input.
- No panics on input; the core must also wrap the engine call in `catch_unwind`.

## Supply chain

- Prefer no new dependency. Justify each (maintenance, adoption, licence, advisories) in the PR.
- Exact pins, lockfiles committed, `--locked` builds; npm 7-day `minimumReleaseAge`; install scripts denied
  unless reviewed (`onlyBuiltDependencies`); `just deny`, `just vet`.
- Engine deps stay pure (`crates/engine/deny.toml`).

## CI (`.github/`)

- Actions pinned to commit SHAs; least-privilege `permissions:`; `persist-credentials: false`.
- Untrusted event data (titles, branch names) only via `env:`, never interpolated into `run:`.
- No `pull_request_target` running fork code with secrets. zizmor checks workflows.

## Tests for security behaviour

- Oversized, deeply nested, malformed and wrongly encoded input is rejected with the expected error.
- IPC: unknown fields, oversized and invalid payloads rejected.
- Sanitiser: script, event handlers, remote resources, `javascript:` URLs removed.

## When to write an ADR

New outbound host, new capability or plugin, CSP/sandbox change, new secret, new data leaving the device,
new storage of personal data, weakening any rule above.
