# Email Analyser – Architecture & Repository Design

Dec 7, 2026 · @Alexis

## Summary and key decisions

Build one Tauri 2 app with a React UI and a pure-Rust backend for individual users on Windows, macOS, Linux and iPadOS. Users build it themselves from the repository; it runs with no local network port and no embedded interpreter. It analyses offline `.eml` files and mail from Gmail and Microsoft accounts. Emails are hostile input: everything is designed around that. Macro analysis and machine learning are out of scope; attachments and links are checked against VirusTotal with the user's own key.

| #   | Decision                                                                                                   | Why                                                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **Tauri 2** as the app shell (Rust core + system webview)                                                  | One shell for all four targets; iOS is first-class since 2.0; small binaries; capability-based permission model for every IPC command.                                                                    |
| D2  | **All backend logic in Rust**, no Python                                                                   | Mature email crates (`mail-parser`, `mail-auth`, `ammonia`, `yara-x`); memory-safe and fast on hostile input; no interpreter to embed on iPadOS.                                                          |
| D3  | **Analysis engine is a separate crate with no I/O**: bytes in, report out                                  | Code that touches attacker-controlled bytes cannot open files, sockets or the keychain. Enforced by its dependency list and `cargo-deny` bans, not by convention.                                         |
| D4  | **Rust types are the contract**: `tauri-specta` generates TypeScript types and typed command wrappers      | UI and backend cannot drift; CI fails if the committed bindings are stale.                                                                                                                                |
| D5  | **Mail sources in v1: offline `.eml` files, Gmail API, Microsoft Graph**                                   | Read-only OAuth scopes, no stored passwords, no IMAP. Each user registers their own OAuth app, since no shared app is distributed.                                                                        |
| D6  | **For individual users**, no central management                                                            | No MDM, policy server or accounts; everything is configured in the app's Settings.                                                                                                                        |
| D7  | **VirusTotal with each user's personal API key**, entered in Settings behind a warning banner              | Attachment hashes and link domains are looked up automatically once a key is set; full URLs and file uploads only per user action, because VirusTotal adds every queried indicator to its public dataset. |
| D8  | **Optional SIEM export** of analysis results (file, syslog over TLS or HTTPS)                              | Lets security-minded individuals feed results into their own SIEM; off by default, personal data excluded by default.                                                                                     |
| D9  | **Local-first and GDPR by design**, with user-adjustable retention thresholds                              | Data minimisation and storage limitation are settings with safe defaults; nothing leaves the device unless the user enables it.                                                                           |
| D10 | **No distributed binaries**: the repo ships a build script per platform and users build the app themselves | No app-store review or signing certificates to protect; users run exactly the code they can inspect.                                                                                                      |
| D11 | **Monorepo**: one `cargo` workspace + `pnpm` workspace, one task runner, pinned toolchains                 | Reproducible builds and a single CI pipeline with one SBOM per ecosystem.                                                                                                                                 |
| D12 | **One SQLCipher database for all stored data**, blobs included; schemas in [data-storage.md](data-storage.md) | One key, atomic erasure and retention, no unencrypted files next to the DB; dedupe by SHA-256, never by `Message-ID`.                                                                                       |

All framework versions below reflect the state as of December 2026.

## Architecture overview

Two trust zones on the device: the React UI (untrusted, it displays hostile content) and the Rust backend. Inside the backend, the app core owns secrets, storage and network, while the analysis engine crate only receives bytes and returns a report.

&#91;embedded content: architecture · 3 trust zones, 1 broker\]

A typical flow: the app core fetches a raw message over TLS, stores it encrypted, passes the bytes to `engine::analyse()`, stores the typed report and returns it to the UI. If the user enabled lookups, the core looks up attachment hashes and link domains at VirusTotal, and with SIEM export enabled it sends a summary event. The UI never receives raw HTML, only the sanitised version, which it shows inside the sandboxed iframe.

## Code flow: importing a new email

Import returns at once with a message id; parsing, authentication checks and reputation lookups run in the background, and the UI reloads when the core emits `analysis_done`. The UI never sees a file path, raw bytes or raw HTML.

**Example:** the user drags `invoice_0423.eml` onto the window. It claims to come from PayPal, a link shows `paypal.com` but points to `paypa1-secure.xyz`, and it carries an `invoice.html` attachment.

&#91;embedded content: import flow · 12 steps across 5 components\]

1. **Drop or pick (UI → core).** A drop arrives as Tauri's `WindowEvent::DragDrop` directly in the core; the file picker is opened by the core via `tauri-plugin-dialog`. Either way the core gets the path, the UI only calls the generated `commands.importMessages()`. Mail fetched from Gmail or Microsoft Graph enters at step 2 with the raw bytes from `sync::fetch_raw()`.
2. **Read and dedupe (core → store).** `import::read_capped(path, 50 MB)` reads the bytes; `sha256(bytes)` is looked up with `store.find_by_hash()`. A known hash returns the existing id and the flow continues as in the next section.
3. **Persist first (core → store).** `store.insert_raw(hash, bytes)` writes the encrypted raw message with `status = analysing`, so nothing is lost if analysis crashes.
4. **Answer the UI (core → UI).** The command returns `{ id, status: "analysing" }`; the list shows a spinner row. Progress arrives as typed `analysis_progress` events.
5. **Analyse (core → engine).** `spawn_blocking(|| catch_unwind(|| engine::analyse(&bytes, &Limits::default())))` under a 10 s `timeout`. Inside the engine: `parse::message` (headers, `Received` chain, MIME parts), `sanitize::html` (`ammonia`, remote images stripped), `links::extract` (finds text `paypal.com` vs. target `paypa1-secure.xyz`, look-alike score high), `attachments::inspect` (`invoice.html` is HTML with a password form, YARA-X rule `html_credential_form` matches).
6. **Report back (engine → core).** A typed `Report` with parts, links, attachments, rule matches and `engine_version` / `rules_version`.
7. **Authenticate (core → DNS).** `auth_checks::verify(bytes)` with `mail-auth`: DKIM signature from `d=paypa1-secure.xyz`, SPF best-effort from the top `Received` header, DMARC for `paypal.com` = **fail**. Results are stored with a timestamp, because DKIM keys rotate and the check may not be repeatable later.
8. **Reputation (core → VirusTotal, if a key is set).** `reputation::lookup()` sends the attachment SHA-256 and the link domain `paypa1-secure.xyz`, never full URLs; local cache first, then the API within 4 requests per minute. Here: the hash is unknown, the domain has malicious verdicts.
9. **Score, save, export (core → store, SIEM).** `scoring::combine(report, auth, reputation)` produces the verdict **Phishing (high)** with findings and their evidence; `store.save_report()` sets `status = done`. If SIEM export is on, `siem::enqueue(event)` queues an ECS event without addresses or subject.
10. **Notify (core → UI).** Typed event `analysis_done { id }`; TanStack Query invalidates `['message', id]` and the list row turns red.
11. **Investigate: summary (UI → core).** The user opens the message; `get_report(id)` returns verdict, findings and auth results. Nothing is rendered from the email yet.
12. **Investigate: content (UI → core).** On "Show content", `get_safe_body(id)` returns the sanitised HTML, shown in the sandboxed `iframe` via `srcdoc`. Links are rewritten to inert markers; clicking one opens a panel with the real target, punycode decoded, never a browser.
13. **Investigate: deeper, on demand.** "Raw headers" calls `get_headers(id)` (shown as plain text). "Check URL" sends one full URL to VirusTotal, query string removed by default. "Upload to VirusTotal" on `invoice.html` shows the sharing warning, then calls `upload_attachment(id, part)`. "Export" writes a report file through the core's save dialog.

## Code flow: opening an email imported earlier

An email imported earlier opens from the encrypted store with no parsing and no network, unless the engine or rules have changed since; then the stored report shows at once, marked as outdated, while a local re-analysis runs from the stored raw bytes.

**Example:** three weeks later the user reopens `invoice_0423.eml`. Since then an app update shipped new YARA rules.

&#91;embedded content: reopen flow · 1 decision, 2 paths\]

1. **Unlock if needed.** After auto-lock, the core fetches the database key from the keychain; on iPad and Mac this is gated by Face ID / Touch ID through the keychain item's access control.
2. **List (UI → core → store).** `list_messages({ cursor, filter })` reads only indexed metadata (sender, subject, date, verdict, status). Bodies are not decrypted for the list.
3. **Open (UI → core).** `get_report(id)` loads the stored report and compares its `engine_version` and `rules_version` with the running app.
4. **Versions current:** the stored report is returned as is. No engine call, no DNS, no VirusTotal.
5. **Versions outdated:** the stored report is returned with `stale: true` (UI shows "Analysed with rules v12, re-checking…"), and the core starts `reanalyse(id)` in the background: raw bytes from the store → `engine::analyse()` → new report saved as a new revision → `analysis_done` event. Here the new rules add a finding, and the UI highlights what changed. If the retention setting has already removed the raw bytes, the stored report is shown with a note that re-analysis is not possible.
6. **What is never redone automatically.** DKIM/SPF/DMARC results stay those from import time, shown with their date, because keys and DNS records change. VirusTotal results are cached (24 h by default, adjustable); "Refresh reputation" re-queries on demand.
7. **Content on demand.** `get_safe_body(id)` re-sanitises from the raw bytes when the sanitiser version changed or the cache expired, otherwise returns the cached sanitised HTML. Investigation then continues as in steps 11 to 13 above.
8. **History.** Each re-analysis keeps the previous report revision, so the user can see when and why a verdict changed.

## Mail sources

Three sources in v1, all feeding raw RFC 822 bytes into step 2 of the import flow, so the pipeline after that point is identical.

| Source                      | How mail arrives                                                                                 | Permission                               | Set-up by the user                                                                                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Offline `.eml` files        | Drag and drop or the core's file dialog                                                          | None                                     | None                                                                                                                                                           |
| Gmail                       | `users.messages.get` with `format=raw` for messages the user selects (folder/label + date range) | `gmail.readonly` (read-only)             | Create a Google Cloud project, enable the Gmail API, create an OAuth client ("Desktop app"; "iOS" for iPad) and paste the client ID into Settings              |
| Microsoft 365 / Outlook.com | `GET /me/messages/{id}/$value` (raw MIME) for selected folder + date range                       | Delegated `Mail.Read` + `offline_access` | Register a public-client app in Microsoft Entra (personal and work accounts), add the redirect URIs from `docs/BUILDING.md`, paste the client ID into Settings |

- **Sign-in:** OAuth 2.0 authorisation code + PKCE in the system browser (loopback redirect on desktop, `ASWebAuthenticationSession` with a custom scheme on iPadOS). Refresh tokens go straight into the keychain; the UI never sees a token.
- **Fetching is on demand:** the user picks a folder and time range and presses "Fetch"; there is no background sync. Already-imported messages are skipped by their SHA-256 hash.
- **Gmail limitation:** a personal Google Cloud project stays in "Testing" status, where Google expires refresh tokens with Gmail scopes after 7 days. The app detects `invalid_grant` and asks the user to sign in again; Google Workspace users can set the project to "Internal" to avoid this.
- **No sending, no changes:** only read scopes are requested; the app never moves, labels or deletes mail at the provider.

## Settings: VirusTotal with a personal key

Each user pastes their own VirusTotal API key under **Settings → Integrations → VirusTotal**; until then no lookup leaves the device. VirusTotal's documentation states that every indicator queried through the API is scanned and added to its dataset, visible to its community, so the app sends only what cannot identify a person unless the user asks for more.

- **Storing the key:** `set_vt_key(key)` writes it to the keychain; the field is write-only and afterwards shows only the last four characters. "Test key" runs one hash lookup.
- **Warning banner:** shown in Settings while a key is stored and as a confirmation dialog before the first lookup:

> Lookups go to VirusTotal (Google). Everything you look up — file hashes, domains, URLs — is added to VirusTotal's dataset and visible to its community. Uploaded files can be downloaded by other VirusTotal customers. Your free key allows 500 lookups per day, 4 per minute, and is for non-commercial use only.

| What                                                            | Sent when                                                                                        | Why this default                                                                                         |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Attachment SHA-256                                              | Automatically on import (can be switched off)                                                    | A hash reveals nothing about content that VirusTotal does not already know                               |
| Link domains (registered domain only, e.g. `paypa1-secure.xyz`) | Automatically on import (can be switched off)                                                    | Domain reputation catches most phishing without sending paths or personal tokens                         |
| Full URL                                                        | Only when the user clicks "Check URL"; query string and fragment removed unless the user opts in | VirusTotal visits a submitted URL, which can consume one-time links (password reset, login, unsubscribe) |
| File upload                                                     | Only on "Upload to VirusTotal", per file, after a second confirmation                            | Uploaded files become available to other VirusTotal customers                                            |

- **Rate limiting:** the `reputation` crate queues lookups at 4 per minute and stops at the daily cap; results are cached (24 h by default, adjustable) and shown with their date.

## SIEM export

SIEM export is off by default; when enabled, the core emits one event per finished analysis (step 9 of the import flow) and, optionally, one per re-analysis. It lives in its own `siem` crate and reaches the network only through the egress allowlist, to which the configured endpoint is added.

| Target | Transport                                                         | Format                                            | Secret                                        |
| ------ | ----------------------------------------------------------------- | ------------------------------------------------- | --------------------------------------------- |
| File   | NDJSON files in a user-chosen folder, daily rotation              | JSON with Elastic Common Schema (ECS) field names | None                                          |
| Syslog | RFC 5425 syslog over TLS (TLS 1.2+, optional certificate pinning) | CEF or ECS JSON in the message body               | Client certificate (optional) in the keychain |
| HTTPS  | POST batches to a URL (Splunk HEC, Elastic, generic webhook)      | ECS JSON                                          | Bearer token in the keychain                  |

| Field group                                             | Default        | Options                                                    |
| ------------------------------------------------------- | -------------- | ---------------------------------------------------------- |
| Verdict, score, finding codes, rule names, auth results | Included       | Always included                                            |
| Attachment hashes, link domains                         | Included       | Can be excluded                                            |
| Sender domain, message date                             | Included       | Can be excluded                                            |
| Sender/recipient addresses, subject                     | **Excluded**   | Pseudonymised (HMAC-SHA256 with a local key) or plain text |
| Message body, attachments, full URLs                    | Never exported | —                                                          |

- **Delivery:** undelivered events wait in an encrypted on-disk queue and are retried with back-off; the queue is capped by size and by the retention setting.
- **Test and preview:** "Send test event" checks the connection, and "Preview" shows the exact JSON of the next event before anything is sent.

## Privacy and retention (GDPR)

The app is built to GDPR standards even though it runs locally: emails always contain other people's personal data, and many users will analyse work mail. Every retention limit is a setting under **Settings → Privacy** with a privacy-friendly default; a background sweep enforces them.

| Setting                      | Default    | Adjustable range          | When it expires                                                     |
| ---------------------------- | ---------- | ------------------------- | ------------------------------------------------------------------- |
| Raw email (`.eml` bytes)     | 30 days    | 1 day – 1 year, or keep   | Raw bytes deleted; report stays, re-analysis no longer possible     |
| Reports and message metadata | 180 days   | 7 days – 5 years, or keep | Message removed from the app entirely                               |
| Sanitised body cache         | 7 days     | 1 – 30 days               | Re-created from raw bytes on demand, if still kept                  |
| VirusTotal result cache      | 24 hours   | 1 hour – 30 days          | Result looked up again on the next request                          |
| SIEM delivery queue          | 7 days     | 1 – 30 days               | Undelivered events dropped and counted in the log                   |
| Application logs             | 14 days    | 1 – 90 days               | Log files deleted; debug logging switches itself off after 24 hours |
| Auto-lock                    | 15 minutes | 1 minute – 8 hours        | Database key dropped from memory; unlock via OS authentication      |

- **Enforcement:** `store::retention::sweep()` runs at start-up and hourly; SQLCipher runs with `secure_delete` on, and a weekly `VACUUM` reclaims freed pages. Each deletion is logged as counts only, never content.
- **Right of access and portability (Art. 15, 20):** "Export my data" writes a ZIP with all reports as JSON and the stored `.eml` files.
- **Right to erasure (Art. 17):** delete one message, everything from one sender, one connected account (including its tokens), or all data.
- **Privacy by default (Art. 25):** integrations, SIEM export and debug logging are off; logs never contain addresses, subjects or bodies.
- **Third-country transfer:** VirusTotal lookups go to Google; the warning banner says so, and `docs/privacy/` holds a processing-record template for users who analyse mail on behalf of an organisation.

## Security by design

The primary threat is the email itself: every message, header, HTML body and attachment is attacker-controlled. The second threat is the supply chain. Controls are listed per threat and enforced in code, config or CI, never by convention alone.

### Threat model (STRIDE, kept in `docs/security/threat-model.md`)

| Threat                                             | Example                                                                   | Primary controls                                                                                                                                                                                           |
| -------------------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Malicious HTML / script in email                   | `<script>`, `javascript:` links, CSS exfiltration, tracking pixels        | Sanitise in the engine with `ammonia` (allowlist); render only in a sandboxed `iframe` (no `allow-scripts`, no same-origin) with its own CSP; remote images blocked by default                             |
| Parser exploits / resource exhaustion              | MIME bombs, deeply nested multiparts, zip bombs, huge headers             | Safe-Rust parsers (`#![forbid(unsafe_code)]` in our crates); size, depth and time limits per message; analysis on a worker thread with a watchdog; `cargo-fuzz` targets for every parser entry point       |
| Malicious attachments                              | Macro documents, executables, polyglot PDFs                               | Never opened or executed; type sniffing, hashing and YARA-X rules locally; reputation by SHA-256 lookup at VirusTotal; "save to disk" requires explicit user action                                        |
| Personal data reaching VirusTotal's public dataset | Querying a URL with a personal token, uploading a confidential attachment | Only hashes and registered domains automatically; full URLs (query string stripped) and uploads only per user action after a warning; lookups off until the user enters a key                              |
| Consuming one-time links                           | VirusTotal visits a password-reset or login link                          | Full-URL checks are manual, show the exact URL first and strip query strings by default                                                                                                                    |
| SIEM export leaking personal data                  | Addresses and subjects sent to a third-party SIEM                         | Off by default; addresses and subjects excluded or pseudonymised; TLS required; "Preview" shows the exact payload                                                                                          |
| Credential theft                                   | Stolen OAuth refresh token, VirusTotal key, SIEM token                    | OAuth 2.0 + PKCE in the system browser; all secrets only in the OS keychain (Keychain, Credential Manager, Secret Service), read only by the app core; write-only fields in Settings; never sent to the UI |
| Data at rest exposure                              | Lost laptop or iPad, backup leakage                                       | SQLCipher-encrypted SQLite; random 256-bit key stored in the OS keychain; on iPadOS Data Protection class `Complete`; retention sweep deletes expired data                                                 |
| Compromised webview                                | XSS in the UI escalating to native calls                                  | Strict app CSP, no remote origins, Tauri **Isolation pattern**, capability files granting each window only the commands it needs                                                                           |
| Engine code reaching out                           | A compromised dependency in the analysis path phones home                 | The `engine` crate has no network, file or async-runtime dependencies; `cargo-deny` bans them in its dependency tree; all egress goes through the app core's host allowlist                                |
| Supply chain                                       | Typosquatted npm package, hijacked crate                                  | Lockfiles, release-age cooldowns, `cargo-deny` / `cargo-vet`, OSV scanning, SBOM                                                                                                                           |
| Tampered source or build                           | A modified clone or a poisoned build script                               | Signed release tags (`git verify-tag`), build scripts that check lockfiles and toolchain pins before building, published SHA-256 checksums of reproducible builds                                          |

### Principles applied in every layer

- **Least privilege**: Tauri capabilities per window; the engine crate exposes pure functions only; the UI cannot reach the file system or network directly.
- **Validate at every boundary**: `serde` with `deny_unknown_fields` and newtypes for validated values in Rust; generated TypeScript types on the UI side; size limits on every IPC payload.
- **Secure defaults**: remote content off, VirusTotal lookups and SIEM export off until configured, short retention periods, telemetry off, auto-lock after inactivity.
- **Memory-safe throughout**: no C parsers in the analysis path; `unsafe` forbidden in our crates and reviewed in dependencies via `cargo-vet`; no secrets in logs (`tracing` with redaction filters).
- **Security gates in CI**: a PR cannot merge with a failing SAST, dependency or secret scan.
- **Documented decisions**: each security-relevant choice gets an ADR in `docs/adr/`.

## Frameworks and tooling (late 2026)

Every choice is mainstream, actively maintained and works on all four targets; versions are pinned in `mise.toml`, lockfiles and `rust-toolchain.toml`.

### App shell and bridge

| Area                 | Choice                                                                                     | Notes                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Shell                | [Tauri 2](https://v2.tauri.app/blog/) (2.12 current)                                       | Desktop + iOS from one project; capabilities/ACL; Isolation pattern; bundler builds the per-platform packages |
| Rust                 | Stable toolchain, edition 2024                                                             | `rust-toolchain.toml` pins the exact version                                                                  |
| IPC contract         | [`tauri-specta`](https://github.com/specta-rs/tauri-specta) v2                             | Generates TypeScript types and typed command functions from Rust signatures                                   |
| Async runtime        | `tokio` (app core only)                                                                    | The engine crate stays synchronous and runtime-free                                                           |
| Secrets              | `keyring` crate (Keychain / Credential Manager / Secret Service)                           | OAuth tokens, VirusTotal key, SIEM token, DB key; iOS Keychain via the same API                               |
| Database             | SQLite + SQLCipher (`rusqlite`, `bundled-sqlcipher`)                                       | Key from keychain; `secure_delete` on; migrations in Rust                                                     |
| Mail sources         | `oauth2` + `reqwest` with `rustls`; own thin clients for the Gmail API and Microsoft Graph | Raw MIME download only; `.eml` import from local files                                                        |
| Email authentication | [`mail-auth`](https://docs.rs/crate/mail-auth/latest) (DKIM, ARC, SPF, DMARC)              | Lives in the app core because it performs DNS lookups; fuzzed upstream                                        |
| DNS                  | `hickory-resolver` over DNS-over-HTTPS                                                     | Shared by `mail-auth` and the egress allowlist                                                                |
| VirusTotal           | Thin own client for API v3 on `reqwest`                                                    | File, domain and URL reports; rate limiter (4/min, 500/day) and local cache; uploads behind explicit consent  |
| SIEM export          | Own `siem` crate: NDJSON writer, RFC 5425 syslog over `rustls`, HTTPS batch sender         | ECS field names; encrypted on-disk retry queue                                                                |
| Logging              | `tracing` with redaction layer and size/age rotation                                       | No addresses, subjects or bodies in logs                                                                      |

### Frontend (React)

| Area                      | Choice                                                                                  | Notes                                                                          |
| ------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Runtime / package manager | Node.js LTS, `pnpm` 10                                                                  | `minimumReleaseAge` and `onlyBuiltDependencies` set in `pnpm-workspace.yaml`   |
| Language                  | TypeScript, `strict`                                                                    | IPC types generated by `tauri-specta`, never hand-written                      |
| UI library                | React 19 + React Compiler                                                               |                                                                                |
| Build                     | [Vite 8](https://vite.dev/blog/announcing-vite8) (Rolldown) + `@vitejs/plugin-react` v6 | Babel-free; Compiler via `reactCompilerPreset`                                 |
| Routing / data            | TanStack Router + TanStack Query                                                        | Query wraps the generated command functions; no HTTP layer                     |
| State                     | Zustand (UI state only)                                                                 | Data lives in the Query cache                                                  |
| Styling / components      | Tailwind CSS 4 + shadcn/ui (Radix primitives)                                           | Touch-friendly sizing for iPad                                                 |
| Forms / validation        | React Hook Form + Zod                                                                   | Zod validates user input only; IPC payloads are typed and re-validated in Rust |
| Email rendering           | Sandboxed `iframe` + DOMPurify as a second layer                                        | Sanitised HTML arrives from the engine                                         |
| Lint / format             | Biome 2                                                                                 | Includes the React hooks rules                                                 |
| Tests                     | Vitest 4 + Testing Library; Playwright for UI in browser with mocked IPC                | `@tauri-apps/api/mocks` `mockIPC`                                              |

### Analysis engine crate (Rust, no I/O)

| Area             | Choice                                                                | Notes                                                                                                        |
| ---------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| MIME parsing     | [`mail-parser`](https://docs.rs/crate/mail-parser/latest) (Stalwart)  | Safe Rust, fuzzed, used in Stalwart Mail Server; hard limits wrapped around it                               |
| HTML sanitising  | `ammonia`                                                             | Allowlist policy per rendering mode                                                                          |
| HTML to text     | `html2text`                                                           | For previews, search index and URL extraction                                                                |
| URLs and domains | `url`, `linkify`, `psl`, `idna`, `unicode-security`                   | Mismatched link text, punycode and mixed-script look-alike domains; registered domain for reputation lookups |
| Attachments      | `infer` (magic bytes), `sha2`, `zip` with size limits                 | Detect extension spoofing; hashes feed VirusTotal lookups                                                    |
| Pattern rules    | [`yara-x`](https://virustotal.github.io/yara-x/blog/yara-x-is-stable) | Native Rust YARA; rules shipped in the repo and updated with each release                                    |
| Reports          | `serde` + `specta` types                                              | The report type is the contract with the UI and the source of SIEM events                                    |
| Tests            | `cargo-nextest`, `proptest`, `cargo-fuzz`, `insta` snapshots          | Corpus of benign and malicious samples in `testdata/`                                                        |

### Repo-wide tooling

| Area               | Choice                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------- |
| Toolchain pinning  | `mise` (Node, pnpm, Rust, just)                                                          |
| Task runner        | `just` (cross-platform recipes)                                                          |
| Git hooks          | `lefthook` (format, lint, secret scan on commit)                                         |
| Dependency updates | Renovate with grouped, delayed updates                                                   |
| CI                 | GitHub Actions on Windows, macOS, Linux runners; actions pinned by SHA; `zizmor` audit   |
| Security scanning  | Semgrep, CodeQL (TypeScript, Rust), `osv-scanner`, `cargo-deny`, `cargo-vet`, `gitleaks` |
| SBOM / provenance  | CycloneDX for Cargo and npm; Sigstore / GitHub build attestations                        |

## Repository structure

One monorepo with a Cargo workspace and a pnpm workspace; the TypeScript bindings are generated from Rust. Folders map to trust zones, so a reviewer sees from the path which boundary a change touches.

```text
email-analyser/
├─ apps/
│  └─ desktop/                     # the one Tauri app (desktop + iPadOS)
│     ├─ src/                      # React UI (untrusted zone: renders hostile content)
│     │  ├─ app/                   # router, providers, layout
│     │  ├─ features/              # inbox, message-view, reports, accounts, settings (privacy, integrations, SIEM)
│     │  ├─ components/ui/         # shadcn/ui components, warning banner
│     │  ├─ ipc/                   # GENERATED bindings.ts + Query hooks (only place calling Tauri)
│     │  └─ sandbox/               # sandboxed iframe renderer for email HTML
│     ├─ src-tauri/                # app core (trusted broker)
│     │  ├─ src/
│     │  │  ├─ commands/           # #[tauri::command] + #[specta] handlers, one file per feature
│     │  │  └─ lib.rs              # app builder, mobile_entry_point, binding export
│     │  ├─ capabilities/          # per-window permission files (JSON)
│     │  ├─ gen/apple/             # Xcode project for iPadOS (generated, committed)
│     │  ├─ tauri.conf.json        # CSP, isolation pattern, bundle targets per platform
│     │  └─ Cargo.toml
│     ├─ isolation/                # Tauri isolation-pattern page
│     ├─ index.html
│     ├─ vite.config.ts
│     └─ package.json
├─ crates/
│  ├─ engine/                      # analysis (sandboxed zone: NO network, fs, tokio deps)
│  │  ├─ src/
│  │  │  ├─ lib.rs                 # analyse(bytes, limits) -> Report: the only public entry
│  │  │  ├─ parse/                 # mail-parser with limits
│  │  │  ├─ sanitize/              # ammonia policies, html2text
│  │  │  ├─ links/                 # URL extraction, look-alike domains, registered domain
│  │  │  ├─ attachments/           # type sniffing, hashing, YARA-X
│  │  │  └─ report.rs              # Report types (serde + specta)
│  │  ├─ rules/                    # bundled YARA rules
│  │  └─ fuzz/                     # cargo-fuzz targets
│  ├─ sources/                     # .eml import, Gmail API + Microsoft Graph clients, OAuth PKCE
│  ├─ auth-checks/                 # mail-auth + DNS (DKIM, SPF, DMARC, ARC)
│  ├─ reputation/                  # VirusTotal v3 client, rate limiter, cache
│  ├─ siem/                        # ECS/CEF events, file / syslog-TLS / HTTPS senders, retry queue
│  ├─ store/                       # SQLCipher DB, migrations, retention sweep, data export
│  ├─ secrets/                     # keychain access
│  └─ egress/                      # host allowlist, rustls config, DoH resolver
├─ scripts/
│  ├─ build-windows.ps1            # called by `just build-windows`
│  ├─ build-macos.sh               # called by `just build-macos`
│  ├─ build-linux.sh               # called by `just build-linux`
│  └─ build-ipad.sh                # called by `just build-ipad` (needs Xcode)
├─ testdata/
│  ├─ benign/                      # .eml corpus
│  └─ malicious/                   # defanged samples in encrypted archives (git-lfs)
├─ docs/
│  ├─ BUILDING.md                  # user guide: prerequisites, build, OAuth app set-up per provider
│  ├─ adr/                         # architecture decision records
│  ├─ privacy/                     # data-flow description, processing-record template (GDPR)
│  ├─ security/                    # threat model, data-flow diagrams, SECURITY.md process
│  └─ dev-setup.md
├─ .github/
│  ├─ workflows/                   # ci.yml, security.yml, release.yml
│  └─ CODEOWNERS                   # security owners required on capabilities/, egress/, engine/, siem/
├─ Cargo.toml                      # cargo workspace
├─ pnpm-workspace.yaml
├─ mise.toml                       # pinned toolchains
├─ rust-toolchain.toml
├─ deny.toml                       # cargo-deny: licences, advisories, banned deps for engine
├─ supply-chain/                   # cargo-vet audits
├─ justfile                        # all developer and build commands
├─ lefthook.yml
├─ renovate.json
└─ SECURITY.md
```

Three rules keep the structure honest:

1. `apps/desktop/src/ipc/bindings.ts` is generated by `tauri-specta`; CI fails if it differs from a fresh `just bindings`.
2. Only `apps/desktop/src/ipc/` may import `@tauri-apps/api`; enforced by a lint rule.
3. `crates/engine` may not depend on `tokio`, `reqwest`, `std::fs`-using crates or any other workspace crate; `cargo-deny` bans and a CI check on its dependency tree enforce it.

## Local dev setup

A new developer needs `git`, `mise` and the platform's native build tools; `mise install && just setup` does the rest. iPadOS builds need a Mac with Xcode.

### Prerequisites per OS

| OS            | Native prerequisites                                                            | Targets it can build               |
| ------------- | ------------------------------------------------------------------------------- | ---------------------------------- |
| Windows 10/11 | Visual Studio Build Tools (C++ workload), WebView2 (preinstalled on Windows 11) | Windows                            |
| macOS         | Xcode + command line tools; an Apple ID for installing on an iPad               | macOS, iPadOS (simulator + device) |
| Linux         | `webkit2gtk-4.1`, `libayatana-appindicator`, `librsvg`, build-essential         | Linux                              |

### One-time setup

```bash
git clone <repo> && cd email-analyser
mise trust && mise install        # Node, pnpm, Rust, just at pinned versions
just setup                        # pnpm install --frozen-lockfile, cargo fetch --locked, cargo install of dev tools, lefthook install
just bindings                     # export TypeScript bindings from the Rust commands
```

### Daily loops

| Command                   | What it runs                                                                                    | Use when                                   |
| ------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `just dev`                | `pnpm tauri dev`: Vite HMR + incremental Rust rebuild; bindings re-exported on start            | Full-app work on desktop                   |
| `just ui`                 | Vite in the browser with `mockIPC` fixtures                                                     | Pure UI work, fastest loop, no Rust build  |
| `just engine-test`        | `cargo nextest run -p engine` + `insta` snapshot review                                         | Engine work without the app                |
| `just analyse <file.eml>` | Small CLI in `crates/engine/examples/` that prints the report as JSON                           | Exploring analysis on real samples         |
| `just ios-sim`            | `pnpm tauri ios dev` on an iPad simulator                                                       | iPadOS layout checks                       |
| `just check`              | Biome, `tsc`, `cargo fmt`, clippy (`-D warnings`), `cargo-deny`, gitleaks, bindings-drift check | Before every push (also the pre-push hook) |
| `just fuzz`               | `cargo-fuzz` on the parser and sanitiser targets for 10 min                                     | After parser or sanitiser changes          |

### Keeping the Rust loop fast

1. **Engine first:** most analysis work happens in `crates/engine` with tests and the CLI, without building Tauri at all.
2. **Faster builds:** `sccache` for compile caching, the platform's fast linker (`mold` on Linux, the default `ld-prime` on macOS, `lld` on Windows), and `opt-level = 1` for dependencies in the dev profile.
3. **iPadOS:** the same crates compile for `aarch64-apple-ios` and the simulator target; no extra runtime has to be bundled.

### Dev-time security

- No production credentials on dev machines: dev uses a dedicated test mail tenant and the `testdata/` corpus.
- `.env` files are not used; dev secrets go into the OS keychain through `just dev-secrets`.
- Malicious samples are stored defanged (`.eml.txt`) and kept in password-protected archives that only the test harness extracts into memory, so OS indexers and previewers never open them.

## CI/CD, supply chain and release

Every PR runs the same `just check` as developers, plus security scans on all three OS runners; a release is a signed tag with source, SBOM and checksums, and users build the app themselves.

### Pipelines

| Workflow       | Trigger            | Jobs                                                                                                                                                                                                               |
| -------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ci.yml`       | Every PR and push  | Lint, type-check, Rust and TypeScript tests, bindings drift, engine dependency-ban check, UI tests with mocked IPC, and each build script run on Windows / macOS / Linux runners plus an iPad simulator build      |
| `security.yml` | Every PR + nightly | Semgrep, CodeQL (TypeScript, Rust), `osv-scanner`, `cargo-deny`, `cargo-vet`, gitleaks, `zizmor`; 30-min `cargo-fuzz` runs nightly                                                                                 |
| `release.yml`  | Signed tag `v*`    | Builds with every script to prove they work, then publishes a GitHub release with source archive, SBOM (CycloneDX), build attestations and SHA-256 checksums of the reproducible builds. No binaries are attached. |

### Supply-chain rules

- All lockfiles committed and enforced (`--frozen-lockfile`, `--locked`).
- New dependency versions wait a cooldown (e.g. 7 days) via Renovate and `pnpm minimumReleaseAge`; new direct dependencies need a CODEOWNERS security review.
- Every crate in the engine's dependency tree has a `cargo-vet` audit or a trusted import; `unsafe` in new dependencies is flagged for review.
- GitHub Actions pinned to commit SHAs, least-privilege `permissions:` per job, OIDC instead of long-lived secrets.

### Building from source (how users get the app)

Users follow `docs/BUILDING.md`: install the prerequisites above, then run one command. `just build` picks the script for the current OS; each script checks toolchain pins and lockfiles first, then runs `cargo tauri build` (or `tauri ios build`).

| Platform | Command                                                 | Output                    | Signing                                                                                                     |
| -------- | ------------------------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Windows  | `just build-windows`                                    | MSI and NSIS installer    | Unsigned; files built locally carry no download mark, so SmartScreen normally does not intervene            |
| macOS    | `just build-macos`                                      | `.app` and `.dmg`         | Ad-hoc signature; locally built apps are not quarantined, so Gatekeeper lets them run                       |
| Linux    | `just build-linux`                                      | AppImage, `.deb`, `.rpm`  | None needed                                                                                                 |
| iPadOS   | `just build-ipad` (on a Mac with Xcode, iPad connected) | App installed on the iPad | Free Apple ID: the app stops working after 7 days and must be rebuilt; paid Apple Developer Program: 1 year |

Updating means `git fetch --tags`, `git verify-tag vX.Y.Z`, checking out that tag and running the build again. The app has no auto-updater; an optional, off-by-default check compares the running version with the latest release tag on GitHub.

## Risks and open questions

The largest risks come from building outside the app stores: Gmail sign-ins expire weekly, and iPad builds with a free Apple ID stop after 7 days.

| Risk                                                                                                                                                                                   | Impact                                                             | Mitigation                                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A personal Google Cloud project in "Testing" status gets Gmail refresh tokens that expire after 7 days                                                                                 | Gmail users must sign in again every week                          | Clear re-sign-in prompt on `invalid_grant`; `.eml` import as fallback; Workspace users can set the project to "Internal"; publishing it needs Google's restricted-scope verification |
| iPad builds signed with a free Apple ID stop working after 7 days                                                                                                                      | The app must be rebuilt weekly from a Mac                          | Document it in `docs/BUILDING.md`; recommend the paid Apple Developer Program (1-year profiles) for regular iPad use                                                                 |
| VirusTotal's free public API allows 500 requests per day at 4 per minute and must not be used in commercial products ([terms](https://docs.virustotal.com/docs/public-vs-premium-api)) | Lookups queue up on busy days; licence breach if used commercially | Personal keys only, stated in the warning banner; domains deduplicated and cached; lookups queued, never dropped silently                                                            |
| Indicators queried at VirusTotal become part of its dataset ([docs](https://docs.virustotal.com/reference/domain-info))                                                                | Personal data or internal URLs exposed to VirusTotal's community   | Hashes and registered domains only by default; full URLs and uploads per user action, with query strings stripped                                                                    |
| Users build from a modified or outdated clone                                                                                                                                          | Running unreviewed or vulnerable code                              | Signed tags and `git verify-tag` in the build guide; build scripts refuse a dirty tree unless `--allow-dirty` is passed                                                              |
| A parser panic or hang on a crafted email                                                                                                                                              | Analysis aborted, UI waits                                         | `catch_unwind` around the engine call, watchdog timeout, size/depth limits; the crashing sample goes into the fuzz corpus                                                            |
| Linux WebKitGTK differences                                                                                                                                                            | Rendering or CSP quirks                                            | Linux in the CI matrix from the start; UI tests run in WebKit via Playwright                                                                                                         |
| Phishing heuristics without ML                                                                                                                                                         | More false negatives than ML-based tools                           | Transparent rule-based scoring the user can inspect; hash and domain reputation from VirusTotal                                                                                      |
