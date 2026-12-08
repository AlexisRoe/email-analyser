#!/usr/bin/env bash
# Builds the linux app from this checkout. Called by `just build-linux`. See docs/BUILDING.md.
set -euo pipefail
source "$(dirname "$0")/preflight.sh" "$@"
cd apps/desktop
# cargo auditable embeds the dependency list in the binary (docs/BUILDING.md).
pnpm tauri build --runner "$ROOT/scripts/cargo-auditable-runner.sh" -- --locked
echo "done: see target/release/bundle/"
