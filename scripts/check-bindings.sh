#!/usr/bin/env bash
# Concept rule 1: apps/desktop/src/ipc/bindings.ts is generated; fail if it is stale.
set -euo pipefail
cd "$(dirname "$0")/.."
cargo run --quiet --locked -p email-analyser-app --bin export-bindings
if ! git diff --exit-code -- apps/desktop/src/ipc/bindings.ts; then
  echo "error: bindings.ts is stale. Run 'just bindings' and commit the result." >&2
  exit 1
fi
if git ls-files --others --exclude-standard -- apps/desktop/src/ipc/bindings.ts | grep -q .; then
  echo "error: bindings.ts is not committed." >&2
  exit 1
fi
echo "bindings up to date"
