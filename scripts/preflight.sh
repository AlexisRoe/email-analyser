#!/usr/bin/env bash
# Shared checks for every build script: clean tree, pinned toolchains, locked dependencies.
# Usage: source scripts/preflight.sh "$@"   (accepts --allow-dirty)
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

ALLOW_DIRTY=0
for arg in "$@"; do
  case "$arg" in
    --allow-dirty) ALLOW_DIRTY=1 ;;
    *) echo "unknown argument: $arg" >&2; exit 2 ;;
  esac
done

if [[ $ALLOW_DIRTY -eq 0 && -n "$(git status --porcelain)" ]]; then
  echo "error: working tree has uncommitted changes. Build a verified tag (see docs/BUILDING.md)" >&2
  echo "       or pass --allow-dirty to build anyway." >&2
  exit 1
fi

if tag="$(git describe --exact-match --tags 2>/dev/null)"; then
  # EA_SKIP_TAG_VERIFY is for the release workflow only (the runner has no maintainer keys).
  if [[ "${EA_SKIP_TAG_VERIFY:-0}" != "1" ]]; then
    git verify-tag "$tag" || { echo "error: tag $tag has no valid signature" >&2; exit 1; }
  fi
else
  echo "warning: HEAD is not a release tag; you are building unreleased code." >&2
fi

want_rust="$(sed -n 's/^channel = "\(.*\)"/\1/p' rust-toolchain.toml)"
have_rust="$(rustc --version | awk '{print $2}')"
[[ "$have_rust" == "$want_rust" ]] || { echo "error: rustc $have_rust, expected $want_rust" >&2; exit 1; }

want_node="$(sed -n 's/^node = "\(.*\)"/\1/p' mise.toml)"
have_node="$(node --version | sed 's/^v//')"
[[ "$have_node" == "$want_node" ]] || { echo "error: node $have_node, expected $want_node (run: mise install)" >&2; exit 1; }

want_pnpm="$(sed -n 's/^pnpm = "\(.*\)"/\1/p' mise.toml)"
have_pnpm="$(pnpm --version)"
[[ "$have_pnpm" == "$want_pnpm" ]] || { echo "error: pnpm $have_pnpm, expected $want_pnpm (run: mise install)" >&2; exit 1; }

cargo auditable --version >/dev/null 2>&1 \
  || { echo "error: cargo-auditable is missing (run: mise install)" >&2; exit 1; }

pnpm install --frozen-lockfile
cargo fetch --locked
