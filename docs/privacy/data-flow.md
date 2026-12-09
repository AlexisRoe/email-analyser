# Data flows and personal data (GDPR)

Emails always contain third parties' personal data. The app processes it locally; nothing leaves
the device unless the user enables an integration.

| Data | Source | Stored | Leaves the device? | Retention default |
| --- | --- | --- | --- | --- |
| Raw email (`.eml` bytes) | file, Gmail, Graph | encrypted DB | never | 30 days |
| Report + metadata (sender, subject, date, verdict) | engine | encrypted DB | never | 180 days |
| Sanitised body cache | engine | encrypted DB | never | 7 days |
| Attachment SHA-256, registered link domains | engine | VT cache | to VirusTotal if a key is set (on by default then, can be switched off) | 24 h cache |
| Full URL (query stripped) | user action | VT cache | to VirusTotal per click | 24 h cache |
| Remote images of a message (danger mode) | user action (session-only) | not stored (memory) | to the hosts named in the email, fetched by the core without cookies/`Referer`; reveals the analyst's IP and that the mail was opened | — |
| Attachment file | user action | — | to VirusTotal per upload, after second confirmation | — |
| SIEM event (verdict, findings, hashes, domains; no addresses/subject by default) | core | encrypted queue | to the user's SIEM if enabled | 7 days queue |
| OAuth tokens, API keys, DB key | user / providers | OS keychain | to their own provider only | until disconnected |
| Application logs (counts, no content) | core | log files | never | 14 days |

Danger mode ([ADR 0014](../adr/0014-danger-mode-remote-images.md), proposed) is the only flow to arbitrary third-party hosts; it is off by default, resets on restart and shows a warning first.

Third-country transfer: VirusTotal is operated by Google (USA). The in-app warning states this.

Rights: export (Art. 15/20: ZIP of reports + stored `.eml`), erasure (Art. 17: one message, one
sender, one account, or everything), privacy by default (Art. 25: integrations, SIEM and debug
logging off).
