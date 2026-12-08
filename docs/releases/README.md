# Releases

Each release has a notes file `docs/releases/vX.Y.Z.md`. The `release` workflow uses it as the text of
the GitHub release and fails at the start if it is missing.

## Making a release

1. Bump the version in `Cargo.toml` (`[workspace.package]`), `apps/desktop/package.json` and
   `apps/desktop/src-tauri/tauri.conf.json`.
2. Write `docs/releases/vX.Y.Z.md`: a summary, what changed (new, fixed, security), known limitations
   and how to verify the release. Link docs with the tag in the URL (`/blob/vX.Y.Z/...`).
3. In [`CHANGELOG.md`](../../CHANGELOG.md), move the `Unreleased` entries into a new `[X.Y.Z] - date`
   section with a short summary, a link to the notes file, and the compare link at the bottom.
4. Merge all of it through a pull request. To test the build jobs first, run the `release` workflow
   manually on the branch (`gh workflow run release --ref <branch>`): it builds on Linux and Windows
   and publishes nothing.
5. Tag the merge commit on `main` and push the tag:

   ```bash
   git switch main && git pull --ff-only
   git tag -s vX.Y.Z -m "vX.Y.Z"
   git push origin vX.Y.Z
   ```

6. The `release` workflow runs the build scripts on Linux and Windows (macOS is deactivated for now),
   then publishes the source archive, SBOMs, checksums and attestations with the notes file as the release text.

Tags are signed (`-s`) so users can run `git verify-tag` ([BUILDING.md](../BUILDING.md)). Exceptions:
`v0.1.0` (created with `gh` through the GitHub API) and `v0.2.0` (created without the signing
key) are not signed.
