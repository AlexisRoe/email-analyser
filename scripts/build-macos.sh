#!/usr/bin/env bash
# Builds the macos app from this checkout. Called by `just build-macos`. See docs/BUILDING.md.
set -euo pipefail
source "$(dirname "$0")/preflight.sh" "$@"
cd apps/desktop
pnpm tauri build -- --locked
echo "done: see target/release/bundle/"
