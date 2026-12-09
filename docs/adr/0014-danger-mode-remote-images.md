# ADR 0014: Danger mode: session-only remote images

- Status: proposed
- Date: 2026-12-09

## Context

The concept blocks remote images by default (threat model: tracking pixels, CSS exfiltration). Analysts sometimes need to see the message as the recipient would, including remote images. Loading them reveals the analyst's IP and that the mail was opened, and can consume one-time URLs. The sandboxed iframe has no network access and must keep none.

## Decision

- "Danger mode" is a per-session UI state, never persisted; it resets on app restart and auto-lock. Default off.
- Enabling shows a warning: tracking pixels fire, the analyst's IP is revealed, the sender may learn the mail was opened.
- Only remote **images** are allowed. Scripts, remote CSS, fonts, iframes, forms and media stay blocked; HTML is still sanitised by the engine.
- The core fetches images, never the webview: only through `egress` (host allowlist rules for this mode, HTTPS only, no cookies, no `Referer`, no credentials, redirect and DNS-rebinding checks against private IP ranges, size cap per image and per message, timeout, content-type sniffing for image types only).
- Results reach the iframe as `data:` URLs inside the sanitised HTML; the iframe CSP stays `default-src 'none'; img-src data:`.
- Fetching is explicit per message after enabling (a "Load images" action), not triggered automatically on open.
- Each fetch is logged as counts only (never URLs).

## Consequences

- Relaxes the threat-model row "remote images blocked by default"; documented in `docs/security/threat-model.md` and `docs/privacy/data-flow.md` (new outbound flow to arbitrary hosts).
- Fetched images are not stored (session memory only), so no new retention class.
- Enforced by: `crates/egress` policy tests, iframe CSP test in `apps/desktop/src/sandbox/`.

## To do when implementation starts

Not done yet; do not ship danger mode without these.

- [ ] Add an "arbitrary host, images only" policy to `crates/egress`, separate from the fixed allowlist for VirusTotal, Gmail and Graph. Needs a CODEOWNERS security review (`egress/`).
- [ ] Tests for the policy: SSRF (localhost, RFC 1918, link-local incl. `169.254.169.254`, IPv6 equivalents, redirects to them, DNS rebinding), oversize images, wrong content type, too many images per message.
- [ ] Test that the iframe CSP is unchanged (`default-src 'none'; img-src data:`) in `apps/desktop/src/sandbox/`.
- [ ] Set this ADR to `accepted`, then update the threat-model status from "planned".
