# ADR 0012: Dependabot instead of Renovate

- Status: accepted
- Date: 2026-12-08

## Context

The architecture concept chose Renovate for grouped, delayed dependency updates, and
`renovate.json` was committed with v0.1.0. The Renovate GitHub app was never installed, so the
configuration was never used. Dependabot is built into GitHub and needs no third-party app with
write access to the repository. Its vulnerability alerts were already on.

## Decision

Dependabot handles all dependency updates; Renovate and `renovate.json` are removed.

- Version updates (`.github/dependabot.yml`): Cargo, npm (pnpm workspace), GitHub Actions and
  the Rust toolchain, weekly, with a 7-day `cooldown`, the same waiting period as pnpm's
  `minimumReleaseAge`. Related packages are grouped (tauri, specta, tanstack, react, vite).
- Security updates (repository setting) are on and skip the cooldown, so advisories get a pull
  request right away.

## Consequences

- One tool and no extra GitHub app.
- Lost compared with the Renovate config: automatic `security-review` labels for major updates
  and engine dependencies, and weekly lock-file maintenance. Review majors and anything under
  `crates/engine/` by hand.
- `mise.toml` tools and the fuzz crate are not covered; bump them by hand.
- A security update younger than 7 days is still refused by pnpm's `minimumReleaseAge`: add the
  exact versions to `minimumReleaseAgeExclude` in `pnpm-workspace.yaml` (with the advisory ID)
  in that pull request. For Cargo, note the advisory ID next to the pin (see `Cargo.toml`).
- Supersedes the "Renovate" choice of the architecture concept (dependency updates row) and the
  `renovate.json` entry in ADR 0011.
