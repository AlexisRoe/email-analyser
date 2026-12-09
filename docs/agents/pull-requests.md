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
