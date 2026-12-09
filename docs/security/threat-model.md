# Threat model (STRIDE)

The primary threat is the email itself: every header, body, attachment and link is
attacker-controlled. The second threat is the supply chain. Each control below is enforced in
code, configuration or CI; the "Where" column points to it. Status reflects the scaffold.

## Trust zones

1. **UI (untrusted)** — `apps/desktop/src/`. Renders hostile content; can only call granted
   IPC commands through the isolation page.
2. **App core (trusted broker)** — `apps/desktop/src-tauri/`, `crates/{sources,auth-checks,
   reputation,siem,store,secrets,egress}`. Owns secrets, storage and network.
3. **Engine (sandboxed)** — `crates/engine/`. Pure function from bytes to report; no I/O.

## Threats and controls

| Threat | Example | Controls | Where | Status |
| --- | --- | --- | --- | --- |
| Malicious HTML / script | `<script>`, `javascript:`, CSS exfiltration, tracking pixels | ammonia allowlist in engine; DOMPurify second pass; iframe `sandbox=""`; per-frame CSP `default-src 'none'`; remote images blocked unless the user enables session-only danger mode ([ADR 0014](../adr/0014-danger-mode-remote-images.md)) | `engine::sanitize`, `src/sandbox/SafeEmailFrame.tsx` | iframe + CSP + DOMPurify done (tested); ammonia stub |
| Parser exploits / exhaustion | MIME bombs, deep nesting, zip bombs | safe-Rust parsers, `forbid(unsafe_code)`; `Limits` on size/depth/parts; worker thread + `catch_unwind` + timeout; fuzzing | `engine::Limits`, `crates/engine/fuzz`, `security.yml` | size limit + fuzz target done; others stub |
| Malicious attachments | macro docs, executables, polyglots | never opened/executed; type sniffing, hashing, YARA-X; save only on explicit action, as an AES zip (`infected`) written by the core, never unpacked; hex view gets preformatted text rows (≤ 256 per call), never raw bytes or paths ([ADR 0015](../adr/0015-hex-view-and-attachment-zip.md)) | `engine::attachments`, `commands/investigate.rs`, `features/case/HexDialog.tsx` | UI + contract done; engine, hex reads, zip writer stub |
| Personal data to VirusTotal | URL with token, confidential upload | only hashes + registered domains automatically; full URL / upload per action with warning; off without key | `reputation::AutoIndicator`, `SecurityNotice` (`lib/notices.ts`) | types + banner done |
| Tracking / SSRF via danger-mode images | tracking pixel reveals analyst IP and that the mail was opened; image URL pointing at localhost, RFC 1918, link-local or cloud metadata, or redirecting there | session-only, off by default, warning; core fetches (never the webview) via a restricted `egress` policy: HTTPS only, no cookies/`Referer`, private-range and redirect checks, size/type/time caps; iframe CSP unchanged (`img-src data:`) | `egress` image policy, `src/sandbox/` | planned ([ADR 0014](../adr/0014-danger-mode-remote-images.md), proposed) |
| Consuming one-time links | VT visits a reset link | manual full-URL checks, query string stripped | `reputation` | planned |
| SIEM leaking personal data | addresses and subject exported | off by default; addresses/subject excluded or HMAC-pseudonymised; TLS only; preview | `siem::PersonalData` (default `Excluded`, tested) | partial |
| Credential theft | stolen refresh token / API key | PKCE in system browser; secrets only in OS keychain; write-only settings; never sent to UI; redacted `Debug` | `secrets::Secret`, `commands::settings` | redaction done (tested) |
| Data at rest | lost laptop, backups | SQLCipher, key in keychain, `secure_delete`, retention sweep | `store`, `store::retention::Settings` | defaults done; storage stub |
| Compromised webview | XSS escalating to native calls | strict CSP, no remote origins, `freezePrototype`, **Isolation pattern** with command allowlist, capabilities deny-by-default for app commands, no fs/shell/http plugins | `tauri.conf.json`, `isolation/`, `build.rs`, `capabilities/` | done |
| Engine reaching out | compromised dependency phones home | engine dep bans (cargo-deny + tree scan); all egress via `egress::Allowlist` | `crates/engine/deny.toml`, `scripts/check-engine-deps.sh` | done (CI) |
| Supply chain | typosquat, hijacked crate | lockfiles + frozen installs; 7-day cooldown (pnpm, Dependabot); install scripts blocked; cargo-deny, cargo-vet, OSV, SBOM; actions pinned by SHA; zizmor | `pnpm-workspace.yaml`, `deny.toml`, `supply-chain/`, `.github/` | done |
| Tampered source or build | modified clone, poisoned script | signed tags + `git verify-tag` in build scripts; dirty-tree refusal; pin checks; attestations + checksums | `scripts/preflight.sh`, `release.yml` | done |
| UI ↔ core input tampering | oversized or malformed IPC payloads | isolation hook size/command check; `deny_unknown_fields`; validated newtypes (`MessageId`); coarse `AppError` | `isolation/index.js`, `commands/` | done |

## Review triggers

Update this document and add an ADR when: a new IPC command or capability is added, a new
network destination is added to the egress allowlist, a dependency enters the engine's tree,
or a new data category is stored or exported.
