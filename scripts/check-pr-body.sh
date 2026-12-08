#!/usr/bin/env bash
# Checks that a pull request body has every section of .github/pull_request_template.md, each
# with some text besides the template's HTML comments ("None" counts).
#   PR_BODY="$(gh pr view --json body -q .body)" bash scripts/check-pr-body.sh
# CI (pr-checks.yml) passes the body through `env:` only, never through `${{ }}` in `run:`.
set -euo pipefail

sections=("Task" "Implemented" "How it was verified" "Security and risks")

# Drop CRs (GitHub sends CRLF from the web editor) and HTML comments, which may span lines.
body="$(printf '%s' "${PR_BODY:-}" | tr -d '\r' | perl -0pe 's/<!--.*?-->//gs')"

status=0
for section in "${sections[@]}"; do
  # Text between "## <section>" and the next "#"/"##" heading, blank lines removed.
  content="$(awk -v want="## $section" '
    { sub(/[ \t]+$/, "") }
    $0 == want { inside = 1; found = 1; next }
    inside && /^##? / { inside = 0 }
    inside && NF { print }
    END { if (!found) exit 1 }
  ' <<<"$body")" || {
    echo "error: section missing: '## $section'" >&2
    status=1
    continue
  }
  if [[ -z "$content" ]]; then
    echo "error: section is empty: '## $section' (write \"None\" if there is nothing to say)" >&2
    status=1
  fi
done

if [[ $status -ne 0 ]]; then
  echo "The pull request description must use .github/pull_request_template.md." >&2
fi
exit "$status"
