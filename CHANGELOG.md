# Changelog

All notable changes to this project. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project uses [Semantic Versioning](https://semver.org/). The full notes of each release, which are
also the text of its GitHub release, are in [`docs/releases/`](docs/releases/).

## [Unreleased]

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

[Unreleased]: https://github.com/AlexisRoe/email-analyser/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/AlexisRoe/email-analyser/releases/tag/v0.1.0
