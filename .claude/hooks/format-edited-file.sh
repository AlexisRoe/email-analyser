#!/bin/sh
# Claude Code PostToolUse hook: formats the file Claude just edited. Never blocks: any
# failure (missing tool, file Biome ignores, syntax error) is silent and exits 0.
# The path comes from the hook's JSON on stdin and is only ever passed as one quoted argument.

input="$(cat)"
if command -v jq >/dev/null 2>&1; then
  file="$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty' 2>/dev/null)"
elif command -v node >/dev/null 2>&1; then
  file="$(printf '%s' "$input" | node -e '
    let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => {
      try { process.stdout.write(String(JSON.parse(s)?.tool_input?.file_path ?? "")); } catch {}
    });' 2>/dev/null)"
else
  exit 0
fi

root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
[ -n "$file" ] && [ -f "$file" ] || exit 0
# Only files inside this repository.
case "$file" in
  "$root"/*) ;;
  *) exit 0 ;;
esac

case "$file" in
  "$root"/apps/desktop/*.ts | "$root"/apps/desktop/*.tsx | "$root"/apps/desktop/*.js | \
  "$root"/apps/desktop/*.json | "$root"/apps/desktop/*.css)
    pnpm -C "$root/apps/desktop" exec biome format --write -- "$file" >/dev/null 2>&1
    ;;
  *.rs)
    rustfmt --edition 2024 -- "$file" >/dev/null 2>&1
    ;;
esac
exit 0
