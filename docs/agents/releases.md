# Releases

Every PR ships its own release. The release procedure and notes format are in
[docs/releases/README.md](../releases/README.md); this file is the agent's short version.

## In the PR

1. **Version** ([semver](https://semver.org/)), counted from the latest published release (`gh release list`):
   `feat` → minor, `fix` and all other types → patch, breaking (`!`) → major (before 1.0.0: minor).
2. **Bump** in all three: `Cargo.toml` (`[workspace.package] version`), `apps/desktop/package.json`,
   `apps/desktop/src-tauri/tauri.conf.json`. Then `cargo check --locked` fails → run `cargo check` once to update `Cargo.lock`.
3. **`CHANGELOG.md`** ([Keep a Changelog](https://keepachangelog.com/en/1.1.0/)): move `[Unreleased]` entries under
   `## [X.Y.Z] - YYYY-MM-DD` with a one-line summary, link the notes file, update compare links at the bottom.
4. **Notes**: `docs/releases/vX.Y.Z.md`, same structure as the previous one (summary, what's new, known
   limitations, verify). Doc links use the tag: `/blob/vX.Y.Z/...`.
5. `just check`, commit (`docs: prepare vX.Y.Z release` if separate), push.

No draft GitHub release: the `release` workflow creates the release from the tag and would fail if one exists.

## After the user merges

```bash
git switch main && git pull --ff-only
git tag -s vX.Y.Z -m "vX.Y.Z"   # signed; if no signing key is set up, ask the user
git push origin vX.Y.Z
```

The `release` workflow only publishes the notes file as the release (tag must be on `main`). No build;
run `gh workflow run build` manually if needed. Check with
`gh run watch` and `gh release view vX.Y.Z`.

Never move, delete or re-push a tag; fix a broken release with the next patch version.
If another PR took the version first: rebase, take the next free version, rename notes and changelog.
