# Roadmap

Goal: a fully working local application (v1.0.0). Order matters: each issue names its successor under
"Next". UI first, on a frontend-only demo mode; then the backend in vertical slices, each switching the
matching UI from demo fixtures to the real backend. Demo mode stays available.

Labels: `area:*`, `prio:P0`–`P3`, `type:*`. One milestone per phase. Each issue is one PR with its own
release ([pull-requests.md](agents/pull-requests.md), [releases.md](agents/releases.md)).

## M0 Setup

- [#36](https://github.com/AlexisRoe/email-analyser/issues/36) issue template, roadmap doc

## M1 UI + Demo mode (frontend only, exit: whole UI clickable without backend)

- [#37](https://github.com/AlexisRoe/email-analyser/issues/37) report contract v1 (types, stub commands)
- [#38](https://github.com/AlexisRoe/email-analyser/issues/38) app shell v2
- [#39](https://github.com/AlexisRoe/email-analyser/issues/39) demo mode (fixtures, mock backend)
- [#40](https://github.com/AlexisRoe/email-analyser/issues/40) All cases / open .eml
- [#41](https://github.com/AlexisRoe/email-analyser/issues/41) case menu, verdict, notes, labels
- [#42](https://github.com/AlexisRoe/email-analyser/issues/42) Body tab
- [#43](https://github.com/AlexisRoe/email-analyser/issues/43) Headers tab
- [#44](https://github.com/AlexisRoe/email-analyser/issues/44) Attachments tab, hex view
- [#45](https://github.com/AlexisRoe/email-analyser/issues/45) IOCs tab
- [#46](https://github.com/AlexisRoe/email-analyser/issues/46) Settings, Accounts
- [#47](https://github.com/AlexisRoe/email-analyser/issues/47) guided tour, demo e2e, a11y

## M2 Core analysis pipeline (exit: import an .eml, see a real report)

- [#48](https://github.com/AlexisRoe/email-analyser/issues/48) keychain, SQLCipher, AppState
- [#49](https://github.com/AlexisRoe/email-analyser/issues/49) store repositories, retention, erase
- [#50](https://github.com/AlexisRoe/email-analyser/issues/50) MIME parsing
- [#51](https://github.com/AlexisRoe/email-analyser/issues/51) sanitise, IOC extraction
- [#52](https://github.com/AlexisRoe/email-analyser/issues/52) attachments, YARA-X
- [#53](https://github.com/AlexisRoe/email-analyser/issues/53) findings, heuristics
- [#54](https://github.com/AlexisRoe/email-analyser/issues/54) egress, DKIM/SPF/DMARC/ARC
- [#55](https://github.com/AlexisRoe/email-analyser/issues/55) scoring, revisions
- [#56](https://github.com/AlexisRoe/email-analyser/issues/56) import pipeline, real commands

## M3 Complete local features

- [#57](https://github.com/AlexisRoe/email-analyser/issues/57) remaining commands, exports
- [#58](https://github.com/AlexisRoe/email-analyser/issues/58) settings, retention scheduler, auto-lock
- [#59](https://github.com/AlexisRoe/email-analyser/issues/59) VirusTotal

## M4 Integrations

- [#60](https://github.com/AlexisRoe/email-analyser/issues/60) Gmail, Microsoft Graph
- [#61](https://github.com/AlexisRoe/email-analyser/issues/61) SIEM export

## M5 Release

- [#62](https://github.com/AlexisRoe/email-analyser/issues/62) hardening, packaged builds, v1.0.0

## Backlog

- [#63](https://github.com/AlexisRoe/email-analyser/issues/63) danger mode (ADR 0014)
- [#64](https://github.com/AlexisRoe/email-analyser/issues/64) iPadOS build
