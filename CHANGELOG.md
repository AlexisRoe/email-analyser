# Changelog

All notable changes to this project. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project uses [Semantic Versioning](https://semver.org/). The full notes of each release, which are
also the text of its GitHub release, are in [`docs/releases/`](docs/releases/).

## [Unreleased]

## [0.14.0] - 2026-12-10

UI and UX review: calmer top bar, icon case tabs, sticky section bars, a notes drawer with dated
Markdown notes, and a logo menu on every page.
Full notes: [docs/releases/v0.14.0.md](docs/releases/v0.14.0.md).

### Added

- Case tabs with icons (Dashboard, Headers, Body, Attachments, IOCs); labels unfold on hover or focus
  and stay open on the current tab. New empty Dashboard page (`/case/$id/dashboard`).
- Sticky sub-bar under the top bar (same height) with shadcn line tabs on Body, Headers,
  Attachments, IOCs and Settings; page actions sit on its right.
- Settings and Accounts show in the top bar as the current page with an icon and a Back button
  (previous page, else the inbox).
- Logo menu on every page. Outside a case it lists recent cases (with loading and empty states)
  and disables the case actions; Settings/Accounts reached from a case keep that case's menu.
- Notes drawer (top-bar button with note count, case pages only), floating on the right: your
  verdict, labels, and dated notes written in a Markdown subset (toolbar, preview, ⌘B/⌘I, ⌘↵ adds),
  newest first, scrollable, delete with confirmation.
- IPC: `add_note` (returns the stored note) and `delete_note` replace `set_note`; `StoredReport`
  carries `notes: Vec<Note>` instead of `note`. Rust validates blank/oversized text and note ids.

### Changed

- Demo mode shows an amber "Demo" badge next to the logo (details and Exit demo in a popover)
  instead of the full-width banner.
- Attachments filter chips and the Settings section links are now tabs; Settings shows one section
  at a time, without cards, left-aligned and wider (Integrations in columns). Accounts lays the
  provider cards side by side.
- Case menu summary: Subject label, Message-ID, file name and file size rows; the estimated risk
  is its own part of the panel. Notes, labels and your verdict moved to the notes drawer.

### Removed

- "Analysis runs on this computer" badge and the theme toggle in the top bar (theme stays in
  Settings → Appearance).
- "Nothing in this email has been loaded…" footer on case pages.
- SHA-256, SPF/DKIM/DMARC chips and the attachment/link count in the case menu summary.

## [0.13.0] - 2026-12-10

Settings and Accounts: appearance, integrations, privacy and retention, erasure, tracked header groups,
demo mode, about; connect/disconnect cards for Gmail and Microsoft.
Full notes: [docs/releases/v0.13.0.md](docs/releases/v0.13.0.md).

### Added

- Settings page with section links: Appearance (theme), Integrations, Privacy & retention, Erase data,
  Tracked header groups, Demo mode, About.
- Integrations: VirusTotal key (masked, write-only, last four shown, removable) with the VirusTotal
  notice and the automatic hash/domain lookup toggles; Gmail and Microsoft OAuth client IDs; SIEM
  export (file, syslog over TLS, HTTPS; ECS JSON or CEF; field groups, addresses and subject
  excluded/pseudonymised/plain; write-only bearer token; "Send test event"; "Preview next event").
- Privacy & retention: the six retention classes plus auto-lock, with the concept's ranges;
  "Export my data".
- Erase data: one message, one sender, one connected account (with its tokens) or everything, each
  behind a confirmation dialog.
- Editor for the tracked header groups shown in the Headers tab.
- Accounts page (`/accounts`, linked from the menu): one card per provider; read-only scope shown;
  connect needs a client ID; connected address, expired sign-in, disconnect.
- Stub commands with Rust-side validation: `get_integrations`, `clear_vt_key`, `set_oauth_client_id`,
  `set_siem_settings`, `set_siem_token`, `test_siem`, `preview_siem_event`, `list_accounts`,
  `connect_account`, `disconnect_account`, `export_my_data`; `delete_messages` gains the `account`
  scope.
- Demo mode implements all of them; integrations and accounts persist in `localStorage` (hints only,
  never a key or token). Connecting signs in to a made-up mailbox.
- Forms use React Hook Form 7.92.0 with `@hookform/resolvers` 7.0.10 (Zod); secret fields are cleared
  after every submit.

## [0.12.0] - 2026-12-10

IOCs tab: every link, domain, IP address and image in the email, defanged, with local checks.
Full notes: [docs/releases/v0.12.0.md](docs/releases/v0.12.0.md).

### Added

- IOCs tab with four sub-tabs whose counts add up to the tab badge: Links (reader sees / click goes
  to / check), Domains (appears in, relation to sender and your organisation, lookalikes),
  IP addresses (Received hop, reported name, SPF, private ranges) and Images (cards; nothing is
  loaded or rendered).
- "Flagged only" filter and "Copy all IOCs" (defanged, one per line, no duplicates).
- "Check URL" on http(s) links: the VirusTotal notice (`lib/notices.ts`) is shown before the first
  lookup of the session; results come from the stored report. "WHOIS · DNS" is shown disabled with a
  tooltip until the core has lookups.
- "Findings in Links/Domains/IP addresses/Images" (numbered as on the Body tab, detail card outlines
  the row) and "What to look for" per sub-tab.
- Case tabs show counts and a red dot when a risk finding points into the section.
- `refang()` with round-trip tests for `defang()`.

## [0.11.0] - 2026-12-09

Attachments tab: what each file claims to be and actually is, a paged hex view and the export contract.
Full notes: [docs/releases/v0.11.0.md](docs/releases/v0.11.0.md).

### Added

- Attachments tab: filter strip (All, one chip per file), one card per attachment with "Claims to be",
  "Actually is", "Shown as" (inline, `cid:`), size, SHA-256, "Disguised file type" / "Type verified"
  (declared type, name and sniffed type must agree; double extensions like `.pdf.html` count),
  reputation badge placeholder, "Copy hash".
- "Inspect contents": hex dialog, 256 rows (4 KiB) per page from `get_hex`, virtualised, file
  signature highlighted, rows rendered as text only.
- "Save in password-protected .zip": new stub command `save_attachment_zip` (core opens the save
  dialog, AES zip, password `infected`; returns only saved/cancelled). Granted in `build.rs`,
  `capabilities/main.json`, `isolation/index.js`.
- Right panel: "Findings in Attachments" (numbered as on the Body tab, detail card, "Open in
  Attachments" filters to the file) and "What to look for" (type matches name, double extensions,
  hash reputation).
- Demo: `saveAttachmentZip`, magic-byte highlight in `getHex`, phishing attachment padded past one hex page.
- [ADR 0015](docs/adr/0015-hex-view-and-attachment-zip.md): hex row contract and zip export; threat
  model and data-storage concept updated.

### Fixed

- e2e "case menu leads to All cases" used a case that does not exist and the old menu role.

## [0.10.0] - 2026-12-09

Headers tab: what the headers reveal, the route the email took and every header in a filterable table.
Full notes: [docs/releases/v0.10.0.md](docs/releases/v0.10.0.md).

### Added

- Headers tab with three views. **Detected**: cards for security scanners (Microsoft Defender verdicts
  decoded: SCL, CAT, SFV, BCL, IPV, AuthAs; Proofpoint, Mimecast, Google Workspace, Barracuda,
  SpamAssassin), forwarding (`Resent-*`), newsletter and bulk (`List-*`, `Precedence`) and replies, each
  with "Show headers"; tracked groups not found are listed.
- **Route & authentication**: `Received` hops as a timeline in travel order with delays; SPF, DKIM,
  DMARC and ARC results; the receiving servers' own `Authentication-Results` / `Received-SPF`.
- **All headers**: field, value, group, check. Search, sort, "Flagged only", group chips and custom
  name filters (`X-MS-*`) combine; flagged values are tinted; rendered as text only; virtualised above
  200 rows.
- Right panel: "Findings in Headers" (numbered as on the Body tab, detail card, "Open in Headers"
  outlines the rows) and "What to look for" (domains, authentication, reverse DNS, date, scanners).
- `info` theme token; demo phishing case gains Defender, `Resent-*` and list headers.

### Dependencies

- `@tanstack/react-virtual` 3.14.31 (table virtualisation; same vendor as Query and Router).

## [0.9.1] - 2026-12-09

Faster CodeQL Rust check. Full notes: [docs/releases/v0.9.1.md](docs/releases/v0.9.1.md).

### Changed

- CI: CodeQL Rust reuses a cached cargo registry and target dir (saved from `main`) and skips the
  nightly-only fuzz workspace.

## [0.9.0] - 2026-12-09

Body tab: the email as the recipient saw it, with numbered highlights and "What stands out". Full notes:
[docs/releases/v0.9.0.md](docs/releases/v0.9.0.md).

### Added

- Body tab with Rendered, Plain text and Source views. Rendered uses the unchanged sandboxed frame;
  highlights are CSS on the engine's `data-ea-*` markers, no script in the frame.
- Email header block (From, Reply-To, To, attachments) and "Detected in headers" chips with numbered badges.
- "What stands out": all findings numbered in reading order; a badge or finding opens a detail card with
  defanged evidence, "Why it matters", "Open in …" and "Copy defanged".

## [0.8.0] - 2026-12-09

Case menu: summary, score ring, your verdict, notes, labels and actions. Full notes:
[docs/releases/v0.8.0.md](docs/releases/v0.8.0.md).

### Added

- Case menu (logo on case routes) as a popover panel: subject, From, To, Date, file, size, SHA-256,
  SPF/DKIM/DMARC chips, attachment and link counts, score ring with risk and caution counts.
- "Your verdict" toggle (Phishing, Spam, Legitimate), notes (max 10 000 characters), colour labels (max 10).
- Actions: export report, copy indicators (defanged only), download original `.eml`, run analysis again,
  open another `.eml`, delete case with confirmation. Go to: All cases, Settings.
- `lib/defang.ts`, `label-*` theme tokens.

### Changed

- `CaseMenu` takes the panel as children; it is wired in `app/CaseMenuConnected.tsx`.

## [0.7.0] - 2026-12-09

Home page: open an `.eml`, recent cases, search and filters. Full notes:
[docs/releases/v0.7.0.md](docs/releases/v0.7.0.md).

### Added

- Home (`/`): hero, drop zone with "Choose file" (core's dialog via `src/ipc`), 50 MB note, colour
  legend, recent cases (verdict chip, labels, date), "open the sample case".
- Search and filters (verdict, label, date); states for empty (demo offer), no match, loading error,
  analysing, failed, importing, import error.
- Importing one file opens its case; the list refreshes on `analysis-done` (`useAnalysisDoneSync`).
- Two columns (drop zone | cases) from the `lg` breakpoint, stacked below.
- `just ui-stop` stops the dev server started by `just ui`.
- Theme tokens `risk`, `caution`, `verified`; Playwright tests for the home page.

### Removed

- `ImportButton` (replaced by the drop zone).

## [0.6.0] - 2026-12-09

Demo mode: click through every screen with made-up emails and no backend. Full notes:
[docs/releases/v0.6.0.md](docs/releases/v0.6.0.md).

### Added

- `src/demo/`: synthetic fixtures typed with the generated bindings (phishing case with score 82, legit case,
  newsletter case, bundled sample `.eml`), validated with Zod in tests.
- In-memory backend for all 18 commands: import with simulated analysis and `analysisDone`, notes, labels,
  verdict, delete, hex, URL and attachment lookups; settings in `localStorage`. Reloading resets the data.
- "Demo mode" switch in Settings (reloads the app), persistent "Demo data" banner, "Try demo data" offer on an
  empty case list. `just ui` always runs in demo.
- `useMessages` hook; mutation hooks refresh the message list and report.

### Changed

- `src/ipc/mocks.ts` installs the demo backend. It is now part of the production bundle (loaded only when demo is on).
- Coverage thresholds raised.

## [0.5.1] - 2026-12-09

Tag pushes only publish the release notes; builds are manual. Full notes:
[docs/releases/v0.5.1.md](docs/releases/v0.5.1.md).

### Changed

- `release` workflow: checks the tag is on `main`, publishes `docs/releases/<tag>.md`; no build, SBOMs,
  checksums or attestations.

### Added

- Manual `build` workflow (Linux, Windows, macOS).

## [0.5.0] - 2026-12-09

App shell v2: top bar, case routes, theme. Replaces the sidebar. Full notes:
[docs/releases/v0.5.0.md](docs/releases/v0.5.0.md).

### Added

- Routes `/`, `/case/$id/{body,headers,attachments,iocs}` (empty pages), `/settings`.
- Top bar: logo (case menu on case routes), four case tabs, "Analysis runs on this computer" badge.
- Theme toggle light/dark/system, persisted in `localStorage`.
- `src/lib/strings.ts` for UI text.
- shadcn components: tabs, dialog, dropdown-menu, popover, sheet, table, badge, input, textarea, switch,
  tooltip, toggle-group, scroll-area, select, sonner. New dependency: `sonner`.

### Changed

- Dark mode is the `.dark` class on `<html>` (was `prefers-color-scheme` only).
- Coverage excludes generated `src/components/ui/**`; thresholds raised.

### Removed

- Sidebar `AppNav`, `/accounts` and `/messages/$id` stubs.

## [0.4.0] - 2026-12-09

Report contract v1: the types and stub commands the UI is built against. No analysis logic yet. Full notes:
[docs/releases/v0.4.0.md](docs/releases/v0.4.0.md).

### Added

- `engine::document` (`ParsedDocument` schema 1: headers, received hops, attachments, body info, IOCs) and
  `Report.document`.
- `Finding.why` and `Finding.anchors` (`Anchor`: body marker, header, attachment, IOC).
- App types in `src-tauri/src/model.rs` (`AuthResults`, `ReputationEntry`, `UserVerdict`, `Label`,
  `AttachmentId`); `MessageSummary` and `StoredReport` carry score, verdict, labels, note, auth, reputation.
- Stub IPC commands, denied-by-default and wired in `build.rs`, capabilities and isolation:
  `get_headers`, `get_hex`, `reanalyse`, `set_user_verdict`, `set_note`, `set_labels`, `delete_messages`,
  `get_settings`, `set_settings`, `export_report`, `check_url`, `upload_attachment`. Inputs are validated;
  they return `not_implemented`.
- Typed hooks for the new commands in `src/ipc/queries.ts`.

### Changed

- `Severity` is now `risk | caution | verified` (was `info | low | medium | high`).

## [0.3.2] - 2026-12-09

Roadmap: issue template and `docs/roadmap.md`. Documentation only. Full notes:
[docs/releases/v0.3.2.md](docs/releases/v0.3.2.md).

### Added

- `.github/ISSUE_TEMPLATE/task.md`: task template (context, scope, instructions, acceptance criteria,
  security notes, depends on, next).
- `docs/roadmap.md`: ordered issues #36–#64 by milestone, from UI-first demo mode to v1.0.0.

## [0.3.1] - 2026-12-09

Data storage concept: one SQLCipher database with schemas, plus two ADRs. Documentation only. Full notes:
[docs/releases/v0.3.1.md](docs/releases/v0.3.1.md).

### Added

- `concept/data-storage.md`: storage decision, retention classes, SQL schema (messages, blobs, parsed
  document, indicators, report revisions, auth results, reputation cache, integrations, settings, notes,
  labels, SIEM queue), parsed-document JSON shape, write paths.
- ADR 0013 (single SQLCipher database, dedupe by SHA-256) and ADR 0014 (danger mode: session-only remote
  images, proposed).
- Decision D12 in the architecture concept; threat-model and data-flow entries for danger-mode images.

## [0.3.0] - 2026-12-09

UI foundation: shadcn/ui initialised, views split into hooks and controlled components. Full notes:
[docs/releases/v0.3.0.md](docs/releases/v0.3.0.md).

### Added

- shadcn/ui (`apps/desktop/components.json`, style `new-york`): `alert`, `button`, `card`, `separator`
  primitives, `cn()` in `src/lib/utils.ts`, light/dark theme tokens (incl. `warning`) in `src/styles.css`.
- `@/` import alias for `apps/desktop/src` (TypeScript, Vite, Vitest).
- `just ui-add <component>…`: adds shadcn components with the CLI version pinned in `justfile`;
  `scripts/shadcn-fix-cn.mjs` keeps `cn` imports on `@/lib/utils` instead of the third-party `cn` package.
- Biome rule: views and components must not import `ipc/` or Zustand stores.
- Unit tests for the new hooks and components; e2e test for navigation and the VirusTotal notice.
- Dependencies: `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`,
  `tw-animate-css` (dev).

### Changed

- UI rebuilt from shadcn primitives and theme tokens (no raw palette colours): `AppNav`, `PageHeader`,
  Inbox import button and error alert, Settings card. Dark mode follows the OS.
- Inbox logic moved into `useInbox()`; footer version into `useVersionLabel()`.
- `WarningBanner` replaced by `SecurityNotice` (`Alert variant="warning"`); `VT_WARNING` moved to
  `src/lib/notices.ts`, wording unchanged.
- `Button` default and icon sizes are 44 px for touch.
- UI coverage thresholds raised (lines 48 %, functions 50 %, branches 85 %, statements 51 %).
- Agent docs: `docs/agents/ui-components.md` (setup, `just ui-add`), `docs/agents/frontend.md`
  ("Views, components, hooks"), `apps/desktop/AGENTS.md`, root `AGENTS.md`.

## [0.2.1] - 2026-12-09

Tooling and docs release, no app changes: coding-agent instructions, Conventional Commits and PR
template checks, self-installing git hooks, CI fixes. Full notes:
[docs/releases/v0.2.1.md](docs/releases/v0.2.1.md).

### Added

- `AGENTS.md` at the root, `apps/desktop/`, `apps/desktop/src-tauri/` and `crates/`; each `CLAUDE.md`
  imports its `AGENTS.md`. New guides in `docs/agents/`: IPC command checklist, frontend, shadcn/ui
  components, Rust, testing.
- Conventional Commits for commit messages and PR titles, checked by `committed` (`committed.toml`)
  in a new commit-msg hook and in the new `pr-checks` workflow; Dependabot writes
  `build(deps)`/`ci(deps)` titles.
- Pull request template (`.github/pull_request_template.md`); `pr-checks` fails when one of its
  sections is missing or empty.

### Changed

- `docs/agents/` security checklist, pull-request, release and documentation guides now describe this
  repo: `just` commands, the three version files, signed tags, releases published by the `release` workflow.
- Agents must watch the PR checks after each push and fix failures (`docs/agents/pull-requests.md`).
- `apps/desktop/CLAUDE.md`: generic conventions (MSW, `.components.tsx` suffixes) replaced by the repo's own.
- Git hooks install themselves on `pnpm install` (root `prepare` script, skipped in CI); `just check`
  warns when they are missing.
- pre-commit only formats and lint-fixes the staged files (Biome `--write`, rustfmt) and re-stages
  them; pre-push runs `just check` plus the Rust and UI unit tests, each only when matching files
  are pushed.
- The app core declares only the workspace crates it calls (currently `engine`); the stub crates
  are added back when it starts using them. All crates inherit `repository` from the workspace.
- `docs/dev-setup.md` describes how to merge several Dependabot PRs without breaking
  `pnpm-lock.yaml`.

### Fixed

- `serde` pinned back to 1.0.228: 1.0.229 was yanked and failed `cargo deny`; 1.0.230 is younger than
  the 7-day waiting period.
- Dependabot scans the npm workspace only from the root, so each bump opens one PR that updates
  `pnpm-lock.yaml` instead of a second one for `apps/desktop` without the lockfile.
- CI setup no longer hangs on a stalled Ubuntu mirror until the 15-minute job timeout: apt-get
  has network timeouts, each command is capped at 90 s, and it is retried up to 3 times.
- No more `unused_dependencies` warnings from cargo (Rust 1.100).

## [0.2.0] - 2026-12-08

Tooling release: no app changes. Coverage thresholds, first-setup script, unused-dependency check,
dependency list embedded in built binaries, dependency review, stricter Biome rules, Dependabot
instead of Renovate. macOS is
deactivated in CI for now. Full notes: [docs/releases/v0.2.0.md](docs/releases/v0.2.0.md).

### Added

- `scripts/first-setup.sh` (`just doctor`) checks the local setup and offers to fix it.
- `just coverage` with coverage thresholds for the Rust crates and the frontend.
- Release binaries built by the build scripts embed their dependency list (`cargo auditable`);
  check a built app with `cargo audit bin` (see `docs/BUILDING.md`).
- `just check` reports unused Rust dependencies (`cargo machete`).
- Dependency review on pull requests; `timeout-minutes` on every CI job.
- Stricter Biome rules (`noExplicitAny`, `useImportType`, `noEnum`) and organize-imports.
- Shared Claude Code project settings (`.claude/settings.json`) with a format-on-edit hook.

### Changed

- Biome 2.6.10, taken before the 7-day waiting period ended (maintainer exception).
- macOS test and build jobs deactivated in CI and in the release workflow for now.
- Dependabot replaces Renovate for dependency updates (7-day cooldown, security updates on);
  `renovate.json` removed (ADR 0012).

### Fixed

- `first-setup.sh` detects mise and cargo by probing the login shell instead of searching startup
  files.

## [0.1.0] - 2026-12-08

Scaffold: repository structure, development and build tooling, and security controls. No analysis
features yet. Full notes: [docs/releases/v0.1.0.md](docs/releases/v0.1.0.md).

### Added

- Tauri 2 desktop app (React 19, typed IPC bindings) and the Rust crates from the architecture, as stubs.
- Engine size limit, `just analyse`, and a nightly fuzz target.
- Security controls: strict CSP, isolation pattern, per-command capabilities, sandboxed email iframe,
  `unsafe` forbidden, engine dependency rules.
- Supply chain and CI: exact pins, 7-day waiting period for new versions, cargo-deny, cargo-vet,
  Semgrep, CodeQL, osv-scanner, gitleaks, zizmor; release workflow with SBOMs, checksums and attestations.
- Documentation: ADRs 0001–0011, threat model, privacy notes, development setup, build guide.

[Unreleased]: https://github.com/AlexisRoe/email-analyser/compare/v0.14.0...HEAD
[0.14.0]: https://github.com/AlexisRoe/email-analyser/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/AlexisRoe/email-analyser/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/AlexisRoe/email-analyser/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/AlexisRoe/email-analyser/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/AlexisRoe/email-analyser/compare/v0.9.1...v0.10.0
[0.9.1]: https://github.com/AlexisRoe/email-analyser/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/AlexisRoe/email-analyser/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/AlexisRoe/email-analyser/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/AlexisRoe/email-analyser/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/AlexisRoe/email-analyser/compare/v0.5.1...v0.6.0
[0.5.1]: https://github.com/AlexisRoe/email-analyser/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/AlexisRoe/email-analyser/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/AlexisRoe/email-analyser/compare/v0.3.2...v0.4.0
[0.3.2]: https://github.com/AlexisRoe/email-analyser/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/AlexisRoe/email-analyser/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/AlexisRoe/email-analyser/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/AlexisRoe/email-analyser/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/AlexisRoe/email-analyser/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/AlexisRoe/email-analyser/releases/tag/v0.1.0
