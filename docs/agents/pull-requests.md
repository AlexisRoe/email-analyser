# Pull requests

A reviewer must be able to check the work from the description alone.

## Before opening

1. Task done and proven: `just check` and `just test` pass.
2. Release prepared in the branch ([releases.md](releases.md)).
3. Branch rebased on `main`; commits follow Conventional Commits (`committed.toml`, [dev-setup.md](../dev-setup.md#commit-messages-and-pull-requests)).

## Open

```bash
gh pr create --base main --assignee <requester> --title "<type(scope): subject>" --body-file <file>
```

- Title = first commit header (it becomes the squash commit).
- Assignee = who requested the task: issue author (`gh issue view <n> --json author -q .author.login`),
  else `@me`. Unknown → ask.
- Link the issue: `Closes #<n>`.
- Never merge yourself; the user merges.

## Description

Template: `.github/pull_request_template.md`. The `pr-checks` workflow fails if a section is missing or empty
(check locally: `PR_BODY="$(gh pr view --json body -q .body)" bash scripts/check-pr-body.sh`).

```markdown
## Task
<issue link + quoted task; note changes to the task and who asked>

## Implemented
- <concrete changes with paths: "`commands/settings.rs`: `set_vt_key` rejects non-alphanumeric keys">
- <deliberately left out, and why>
- Release: vX.Y.Z (<patch|minor|major> because <commit types>), `docs/releases/vX.Y.Z.md`

## How it was verified
- `just check`: <result>; `just test`: <N passed>
- <tests added, one per acceptance criterion>
- <manual checks, platform; screenshots for UI>

## Security and risks
<new input paths, IPC commands, capabilities, deps, network/storage, migrations; "None" is valid>
```

Update the description, changelog and notes whenever a later commit changes what the PR does.

## After pushing: watch the pipelines

A PR is not done until every check is green. Local `just check` is not enough: CI uses fresh advisory
databases, other OSes and checks that only run there (CodeQL, semgrep, osv-scanner, zizmor, pr-checks).

1. Wait for the checks: `gh pr checks <n> --watch` (or `gh run watch <run-id>`).
2. On failure, read the log: `gh run view <run-id> --log-failed`, or for one job
   `gh api --allow-escape-sequences repos/{owner}/{repo}/actions/jobs/<job-id>/logs | sed 's/\x1b\[[0-9;]*m//g' | tail -80`.
3. Reproduce locally with the matching `just` recipe, fix the cause (never skip, disable or weaken the check),
   commit with a fitting type (`fix`, `build(deps)`, `ci`), push, and watch again.
4. Failures not caused by the PR (yanked crate, new advisory, flaky mirror) are still fixed in the PR when small;
   otherwise report them to the user and open an issue. Note every CI fix in the description and `CHANGELOG.md`.
5. Report the final check status to the user when handing over the PR.
