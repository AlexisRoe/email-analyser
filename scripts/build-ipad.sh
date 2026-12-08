#!/usr/bin/env bash
# iPadOS build (needs a Mac with Xcode and a connected iPad). Called by `just build-ipad`.
# Deferred: the Xcode project (apps/desktop/src-tauri/gen/apple) has not been generated yet.
set -euo pipefail
echo "iPadOS builds are not set up yet: run 'pnpm tauri ios init' in apps/desktop first" >&2
echo "(see docs/BUILDING.md)." >&2
exit 1
