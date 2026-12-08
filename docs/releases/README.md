# Releases

Each release has a notes file `docs/releases/vX.Y.Z.md`. The `release` workflow uses it as the text of
the GitHub release and fails at the start if it is missing.

## Making a release

1. Bump the version in `Cargo.toml` (`[workspace.package]`), `apps/desktop/package.json` and
   `apps/desktop/src-tauri/tauri.conf.json`.
2. Write `docs/releases/vX.Y.Z.md`: a summary, what changed (new, fixed, security), known limitations
   and how to verify the release. Link docs with the tag in the URL (`/blob/vX.Y.Z/...`).
3. Merge both through a pull request.
4. Tag the merge commit on `main` and push the tag:

   ```bash
   git switch main && git pull --ff-only
   git tag -s vX.Y.Z -m "vX.Y.Z"
   git push origin vX.Y.Z
   ```

5. The `release` workflow runs the build scripts on Linux, macOS and Windows, then publishes the source
   archive, SBOMs, checksums and attestations with the notes file as the release text.

Tags are signed (`-s`) so users can run `git verify-tag` ([BUILDING.md](../BUILDING.md)).
