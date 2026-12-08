# ADR 0011: Monorepo with pinned toolchains

- Status: accepted
- Date: 2026-12-07 (from the architecture concept, decision D11)

## Context

Reproducible builds and one CI pipeline.

## Decision

One cargo workspace + one pnpm workspace, `just` as task runner, `mise` + `rust-toolchain.toml` for pins, exact dependency pins, 7-day cooldown.

## Consequences

`mise.toml`, `rust-toolchain.toml`, `pnpm-workspace.yaml`, `renovate.json` (replaced by
`.github/dependabot.yml`, see ADR 0012).
