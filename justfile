# All developer and build commands. Run `just` to list them.
# Toolchains are pinned in mise.toml and rust-toolchain.toml (`mise install`).

set windows-shell := ["pwsh", "-NoLogo", "-NoProfile", "-Command"]

desktop := "apps/desktop"
# shadcn/ui CLI version (exact, published ≥ 7 days ago). Single source for `just ui-add`.
shadcn := "4.23.1"

default:
    @just --list

# Check the local setup (tools, versions, hooks, GitHub login) and print fixes
doctor:
    bash scripts/first-setup.sh --check

# One-time setup after cloning (after `mise trust && mise install`)
setup:
    pnpm install --frozen-lockfile
    cargo fetch --locked
    pnpm run prepare

# Regenerate the TypeScript IPC bindings from the Rust commands
bindings:
    cargo run --quiet --locked -p email-analyser-app --bin export-bindings

# Full app: Vite HMR + incremental Rust rebuild
dev: bindings
    cd {{desktop}} && pnpm tauri dev

# UI only, in a browser with mocked IPC (fastest loop, no Rust build)
ui:
    cd {{desktop}} && pnpm dev:mock

# Stop the dev server `just ui` started (listener on the fixed Vite port 5173)
ui-stop:
    #!/usr/bin/env bash
    set -euo pipefail
    pids=$(lsof -ti tcp:5173 -sTCP:LISTEN || true)
    if [ -z "$pids" ]; then echo "nothing listening on :5173"; else kill $pids && echo "stopped dev server on :5173"; fi

# Add shadcn/ui components with the pinned CLI, e.g. `just ui-add dialog tabs`; review the output (docs/agents/ui-components.md)
# shadcn 4.x rewrites `cn` imports to the third-party `cn` npm package; we keep our own `@/lib/utils` instead.
ui-add +components:
    cd {{desktop}} && pnpm dlx shadcn@{{shadcn}} add {{components}}
    cd {{desktop}} && node ../../scripts/shadcn-fix-cn.mjs
    cd {{desktop}} && pnpm exec biome check --write src/components/ui src/lib src/hooks

# Engine tests + snapshot review
engine-test:
    cargo nextest run --locked -p engine
    @echo "Review changed snapshots with: cargo insta review"

# Print the engine report for one .eml file as JSON
analyse file:
    cargo run --quiet --locked -p engine --example analyse -- "{{file}}"

# iPad simulator (deferred until `tauri ios init`)
ios-sim:
    @echo "iPadOS is not set up yet: run 'pnpm tauri ios init' in {{desktop}} first." && exit 1

# Everything that must pass before a push (also the pre-push hook and CI)
check: check-hooks lint typecheck rust-lint deny unused-deps check-engine-deps check-bindings secrets-scan

# Formatting and lints (TypeScript + Rust)
lint:
    cd {{desktop}} && pnpm lint
    cargo fmt --all --check

typecheck:
    cd {{desktop}} && pnpm typecheck

rust-lint:
    cargo clippy --locked --workspace --all-targets -- -D warnings

# All tests (Rust + UI unit tests)
test: test-rust test-ui

test-rust:
    cargo nextest run --locked --workspace

test-ui:
    cd {{desktop}} && pnpm test

# All tests with coverage; fails below the thresholds (raise them as coverage grows, see docs/dev-setup.md)
coverage:
    cargo llvm-cov nextest --locked --workspace --ignore-filename-regex src-tauri --fail-under-lines 63
    cargo llvm-cov report --package engine --fail-under-lines 81
    cd {{desktop}} && pnpm coverage

# UI tests in WebKit/Chromium with mocked IPC (needs `pnpm exec playwright install` once)
e2e:
    cd {{desktop}} && pnpm e2e

# Dependency policy: advisories, licences, sources, bans
deny:
    cargo deny --locked check --hide-inclusion-graph

# Unused Rust dependencies (reads the source, no compile). Ignores: [package.metadata.cargo-machete]
# The fuzz crate is skipped: a separate nightly workspace, and `cargo metadata` would write
# an untracked Cargo.lock into it (a dirty tree stops the build scripts).
unused-deps:
    cargo machete --with-metadata --skip crates/engine/fuzz

# Supply-chain audits (cargo-vet)
vet:
    cargo vet --locked

# Concept rule 3: no I/O crates or workspace crates in the engine's tree
check-engine-deps:
    bash scripts/check-engine-deps.sh

# Concept rule 1: committed bindings must match a fresh export
check-bindings:
    bash scripts/check-bindings.sh

# Warn (never fail) when the git hooks are not installed; silent in CI
check-hooks:
    node scripts/git-hooks.mjs check

# Secret scan of the working tree
secrets-scan:
    gitleaks dir --no-banner --redact .

# Fuzz the engine for 10 minutes (needs a nightly toolchain and cargo-fuzz)
fuzz target="analyse" seconds="600":
    cd crates/engine/fuzz && cargo +nightly fuzz run {{target}} -- -max_total_time={{seconds}}

# CycloneDX SBOM for the Cargo workspace
sbom:
    cargo cyclonedx --format json --all

# Store development secrets in the OS keychain (no .env files)
dev-secrets:
    @echo "Not implemented yet: will prompt for test-tenant credentials and store them in the keychain." && exit 1

# Build the app for the current OS
[macos]
build *args: (build-macos args)
[linux]
build *args: (build-linux args)
[windows]
build *args: (build-windows args)

build-macos *args:
    bash scripts/build-macos.sh {{args}}

build-linux *args:
    bash scripts/build-linux.sh {{args}}

build-windows *args:
    pwsh -NoProfile -File scripts/build-windows.ps1 {{args}}

build-ipad *args:
    bash scripts/build-ipad.sh {{args}}
