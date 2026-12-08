#!/usr/bin/env bash
# Concept rule 3: crates/engine must not depend on network, file-system, async-runtime or
# keychain crates, nor on any other workspace crate. Two independent checks:
#   1. cargo-deny bans with crates/engine/deny.toml
#   2. this explicit scan of the engine's normal + build dependency tree
set -euo pipefail
cd "$(dirname "$0")/.."

cargo deny --manifest-path crates/engine/Cargo.toml --config crates/engine/deny.toml check bans

banned_regex='^(tokio|async-std|smol|mio|socket2|hyper|reqwest|ureq|curl|rustls|native-tls|openssl|hickory-resolver|tungstenite|walkdir|tempfile|notify|rusqlite|libsqlite3-sys|keyring|tauri|sources|auth-checks|reputation|siem|store|secrets|egress|email-analyser-app) '

tree="$(cargo tree --locked -p engine -e normal,build --prefix none --no-dedupe | sort -u)"
if hits="$(grep -E "$banned_regex" <<<"$tree")"; then
  echo "error: forbidden crates in the engine's dependency tree:" >&2
  echo "$hits" >&2
  exit 1
fi
# Any path dependency other than the engine itself is another workspace crate.
if paths="$(grep -F '(/' <<<"$tree" | grep -v '^engine ')"; then
  echo "error: the engine depends on workspace crates:" >&2
  echo "$paths" >&2
  exit 1
fi
echo "engine dependency tree ok ($(wc -l <<<"$tree" | tr -d ' ') crates)"
