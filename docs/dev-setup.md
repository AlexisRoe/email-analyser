# Development setup

You need `git`, [`mise`](https://mise.jdx.dev) and the platform's native build tools.
`mise install && just setup` does the rest. iPadOS builds need a Mac with Xcode (not set up yet).

## Prerequisites per OS

| OS | Native prerequisites | Can build |
| --- | --- | --- |
| Windows 10/11 | Visual Studio Build Tools (C++ workload), WebView2 (preinstalled on 11), PowerShell 7 | Windows |
| macOS | Xcode + command line tools | macOS (iPadOS later) |
| Linux | `libwebkit2gtk-4.1-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `build-essential`, `pkg-config` | Linux |

Rust is installed through `rustup`, which reads the pinned version from `rust-toolchain.toml`.

## One-time setup

```bash
git clone git@github.com:AlexisRoe/email-analyser.git && cd email-analyser
bash scripts/first-setup.sh
```

The script (macOS and Linux) checks the native build tools, mise and the pinned tools, rustup and
the pinned toolchain, the GitHub CLI and login, git identity, npm and Rust dependencies and the git
hooks. It lists what it found with the fix command for every gap, then shows the plan and asks
before running it. Each step prints its exact command before it runs. The plan ends with
`just check` and `just test`, so a finished run means the setup works. Options: `--check` only
reports (exit code 1 if something is missing; also `just doctor`), `--yes` runs without asking.
Things only you can do (git identity, unusual distributions) are listed separately; the script
never changes them. To check whether mise and cargo work in a new terminal, the script starts your
`$SHELL` once as a login, interactive shell with a clean environment and reads what it sees. This
works no matter which startup file sets them up, and the environment of an IDE or agent running
the script does not affect the result. If the shell does not start within 5 s, it falls back to
searching the usual startup files. The fix only appends the activation line if your profile does
not already contain it.

The same steps by hand:

```bash
mise trust && mise install   # Node, pnpm, just, gitleaks, zizmor, cargo-deny/vet/nextest/llvm-cov/cyclonedx/machete/auditable
just setup                   # pnpm install --frozen-lockfile (also installs the git hooks), cargo fetch --locked
just bindings                # export TypeScript bindings from the Rust commands
```

## Daily loops

| Command | What it does | Use when |
| --- | --- | --- |
| `just dev` | `tauri dev`: Vite HMR + Rust rebuild, bindings re-exported first | full-app work |
| `just ui` | Vite in the browser with typed `mockCommands` fixtures (`src/ipc/mocks.ts`) | pure UI work |
| `just engine-test` | `cargo nextest run -p engine` + insta snapshots | engine work |
| `just analyse <file.eml>` | prints the engine report as JSON | exploring samples |
| `just test` | all Rust and UI unit tests (`just test-rust`, `just test-ui`) | before committing (pre-push hook) |
| `just coverage` | the same tests with coverage; fails below the thresholds | before pushing tests or code |
| `just e2e` | Playwright (WebKit + Chromium) against mocked IPC | UI flows |
| `just check` | hook check (warning only), Biome, tsc, rustfmt, clippy `-D warnings`, cargo-deny, unused deps (cargo-machete), engine dep check, bindings drift, gitleaks | before every push (pre-push hook) |
| `just vet` | cargo-vet audits | after dependency changes |
| `just fuzz` | cargo-fuzz on `engine::analyse` for 10 min (nightly) | after parser/sanitiser changes |

## Git hooks

`pnpm install` installs the git hooks ([lefthook](https://lefthook.dev), `lefthook.yml`) through
the root `prepare` script (`scripts/git-hooks.mjs`); in CI (`CI=true`) it skips them. `just check`
prints a warning when they are missing, and `just doctor` lists them. Each command runs only when
matching files are staged or pushed, and the commands of one hook run in parallel.

Commits stay fast: pre-commit only formats the staged files, applies safe lint fixes and stages
the result. A lint error that cannot be fixed automatically rejects the commit. Everything that
needs the whole project (tsc, clippy, cargo-deny, tests) runs on pre-push.

| Hook | Command | Runs when | Typical time (warm cache) |
| --- | --- | --- | --- |
| pre-commit | `biome check --write` (staged files, fixes re-staged) | `apps/desktop/**/*.{ts,tsx,js,json,css}` staged | < 1 s |
| pre-commit | `rustfmt` (staged files, fixes re-staged) | `*.rs` staged | < 1 s |
| pre-commit | gitleaks (staged changes) | always | < 1 s |
| commit-msg | `committed` (Conventional Commits, see [below](#commit-messages-and-pull-requests)) | always | < 1 s |
| pre-push | `just check` (Biome, tsc, rustfmt, clippy, cargo-deny, machete, bindings, gitleaks) | always | ~10 s to ~1 min (cargo-deny refreshes the advisory DB) |
| pre-push | `just test-rust` (nextest) | `*.rs`, `*.snap`, `Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml`, `testdata/**` pushed | depends on the change |
| pre-push | `just test-ui` (Vitest) | `apps/desktop/**/*.{ts,tsx,js,json,css}` or `pnpm-lock.yaml` pushed | a few seconds |

Pushed files are the commits not yet on the branch's upstream, or on a new branch the changes
against `origin/main`.

To skip a single command once, use `LEFTHOOK_EXCLUDE=test-rust git push …` (comma-separated
command names from `lefthook.yml`: `biome`, `rustfmt`, `gitleaks`, `committed`, `check`, `test-rust`,
`test-ui`).
`git commit/push --no-verify` skips all hooks and is for emergencies only: CI still runs everything, so the problem shows up on the pull request.

## Commit messages and pull requests

Commit messages follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/),
checked by [`committed`](https://github.com/crate-ci/committed) (config: `committed.toml`) in the
commit-msg hook and again in CI.

```
type(scope)!: subject
```

```
feat(engine): detect credential forms in HTML parts
fix(ipc): reject oversized payloads in the isolation hook
ci: add dependency review to pull requests
build(deps): bump tauri to 2.13.1
```

- **Types:** `feat` `fix` `perf` `refactor` `docs` `test` `build` `ci` `chore` `revert` `security`.
- **Scopes** (optional): `engine` `sources` `auth-checks` `reputation` `siem` `store` `secrets`
  `egress` `app` `ui` `ipc` `sandbox` `ci` `deps` `docs`. Any other scope is rejected.
- **Breaking changes:** `!` after the type/scope, or a `BREAKING CHANGE:` footer.
- **Subject:** at most 72 characters, starts with an imperative verb (`add`, not `added`/`adds`),
  no trailing period. Body lines wrap at 72 characters (a line without spaces, e.g. a URL, may be
  longer).
- **No merge commits** on a branch: rebase onto `main` (`git pull --rebase`) instead of merging it in.
- `fixup!`/`squash!` commits are accepted locally (for `git rebase --autosquash`), but not in a pull
  request.
- `git revert` writes `Revert "…"`, which is rejected: edit it to `revert: <original subject>`.

**Pull requests** are squash- or rebase-merged. A squash merge of several commits uses the **PR
title** as the commit on `main`, so the title follows the same rules. The description uses `.github/pull_request_template.md`; each of its sections
(`## Task`, `## Implemented`, `## How it was verified`, `## Security and risks`) must be present and
not empty ("None" is a valid answer). Check a description locally with
`PR_BODY="$(gh pr view --json body -q .body)" bash scripts/check-pr-body.sh`.

The `pr-checks` workflow (pull requests only) enforces all of this: every commit of the PR
(`committed --no-fixup base..head`), the title, and the template sections. It re-runs when the title
or description is edited. Dependabot is configured (`commit-message` in `.github/dependabot.yml`) to
write `build(deps): Bump …` / `ci(deps): Bump …`; its commits are skipped (`ignore_author_re`, they
are regenerated on every rebase) and its description is exempt from the template, but its title is
checked: shorten it if it exceeds 72 characters.

## Rules the tooling enforces

1. `apps/desktop/src/ipc/bindings.ts` is generated (`just bindings`); CI fails if it is stale.
2. Only `apps/desktop/src/ipc/` may import `@tauri-apps/api` (Biome `noRestrictedImports`).
3. `crates/engine` has no network, file-system, async-runtime, keychain or workspace-crate
   dependencies (`crates/engine/deny.toml` + `scripts/check-engine-deps.sh`).
4. Every new IPC command must be listed in `src-tauri/build.rs` **and** granted in
   `src-tauri/capabilities/main.json` **and** allowed in `isolation/index.js`; otherwise it is denied.
5. `unsafe` is forbidden in all our crates; panicking constructs are linted.

## Coverage thresholds

`just coverage` (CI: the macOS test job, **deactivated for now**, so run it locally) fails when
coverage drops below these values:

| Scope | Tool | Threshold | Where it is set |
| --- | --- | --- | --- |
| Rust workspace (without `src-tauri`) | `cargo llvm-cov` | 63 % lines | `justfile`, `coverage` recipe |
| `crates/engine` | `cargo llvm-cov report` | 81 % lines | `justfile`, `coverage` recipe |
| Frontend (`apps/desktop/src`) | Vitest, v8 | 9 % lines and statements, 8 % functions, 0 % branches | `apps/desktop/vitest.config.ts` |
| `apps/desktop/src/sandbox/` | Vitest, v8 | 100 % of everything | `apps/desktop/vitest.config.ts` |

- The thresholds start just below the coverage measured when they were added; most code is
  still a stub. Raise them as tests come in, never lower them to make a change pass.
- To raise them: run `just coverage`, read the totals (Rust: the `TOTAL` lines; frontend:
  "Coverage summary"), and set each threshold to the measured value rounded down to a whole
  number. Change it in the same pull request that added the tests.
- The engine stays stricter than the rest; target 90 %. The email iframe (`src/sandbox/`) is a
  security boundary and stays at 100 %.
- Not counted: the Tauri shell (`src-tauri`, its tests still run), the generated IPC
  bindings, the IPC mocks, `main.tsx` and the test files.
- HTML reports: `cargo llvm-cov report --html` (`target/llvm-cov/html/`) and
  `apps/desktop/coverage/`.

## Adding dependencies

- **npm:** `pnpm add <pkg>@<exact-version>` in `apps/desktop`. Versions younger than 7 days are
  refused (`minimumReleaseAge`). Install scripts are blocked unless added to
  `onlyBuiltDependencies` in `pnpm-workspace.yaml` (needs review).
- **Rust:** add an exact `=x.y.z` pin to `[workspace.dependencies]`, then run `just deny` and
  `just vet`. New crates need a cargo-vet audit (`cargo vet certify`) or a trusted import.
- Security fixes may skip the cooldown; note the advisory ID next to the pin.
- `just unused-deps` (part of `just check`) runs `cargo machete`. A crate it cannot see being
  used (only through macros, derives or `build.rs`) goes into that crate's
  `[package.metadata.cargo-machete] ignored` list, with a comment giving the reason.

## Dev-time security

- No production credentials on dev machines: use a dedicated test mail tenant and `testdata/`.
- No `.env` files. Development secrets go into the OS keychain (`just dev-secrets`, planned).
- Malicious samples stay defanged and in encrypted archives (`testdata/malicious/README.md`).
- Claude Code: `.claude/settings.json` (committed) denies reading `.env*`, keys and
  `testdata/malicious/`, force pushes, pushes to `main` and `git commit --no-verify`. A
  PostToolUse hook (`.claude/hooks/format-edited-file.sh`) formats each edited file with Biome
  or rustfmt and never blocks. Personal settings go into `.claude/settings.local.json`
  (git-ignored).
- Agent instructions: [`AGENTS.md`](../AGENTS.md) at the root and in `apps/desktop/`,
  `apps/desktop/src-tauri/` and `crates/` (each `CLAUDE.md` imports its `AGENTS.md`); detailed
  guides in [`docs/agents/`](agents/).

## Speeding up Rust builds

Dependencies are built with `opt-level = 1` in dev. Optionally use `sccache`
(`export RUSTC_WRAPPER=sccache`) and `mold` on Linux. Most engine work does not need Tauri at all:
use `just engine-test` and `just analyse`.

## CI

| Event | Lints and checks (`ci / check`, `security`) | Tests and build scripts |
|---|---|---|
| Pull request, push to `main` | Linux | ~~macOS~~ none (macOS deactivated for now) |
| Nightly (and manual dispatch) | Linux | Linux, Windows |

- **macOS is deactivated for now** in `ci` (test and build script jobs, via an `if:` marked
  `macOS off`) and in `release` (the matrix entry is commented out). Until it is back, pull
  requests get no test, coverage or build-script run: run `just test` / `just coverage`
  locally, and dispatch `ci` on the branch for Linux and Windows.

- Every job uses `.github/actions/setup`, which installs only the mise tools that job needs.
  Cargo tools come as prebuilt binaries from each project's own GitHub release, checked
  against the release's SHA-256 digest and attestation; they are not compiled in CI.
- Caches (mise tools, Rust `target/`) are restored on every run but saved only from `main`.
  Pull requests start from `main`'s cache and cannot write to it. Release builds use no cache.
- Linux and Windows regressions show up in the nightly run, not on the pull request. Run the
  `ci` workflow manually (workflow dispatch) on a branch to test those platforms before merging.
- Workflows reference the setup action as `$/.github/actions/setup` (always the commit being
  run). Semgrep's mutable-action-tag rule does not know this syntax, so those lines carry a
  `nosemgrep` comment for that one rule; third-party actions stay pinned by full SHA.
- CodeQL Rust (the slowest scan, ~7 min) runs on pull requests only when `*.rs`, `Cargo.toml`,
  `Cargo.lock`, `rust-toolchain.toml` or `security.yml` changed; it always runs on `main`,
  nightly and dispatch. When skipped, the `codeql (rust)` check still reports success.
- On macOS the test job runs `just coverage` (one instrumented build, in
  `target/llvm-cov-target/`) instead of `just test`; the nightly Linux and Windows runs use `just test`.
- `dependency review` (pull requests only) compares the dependency graph of base and head and
  fails when the pull request adds a dependency with a high or critical advisory. Licence
  policy stays in `deny.toml`.
- Every job has a `timeout-minutes` (about 3× its usual run time), so a hung job does not run
  for GitHub's default of 6 hours.
- `pr-checks` (pull requests only): Conventional Commits for every commit and the PR title, and the
  PR template sections; see [Commit messages and pull requests](#commit-messages-and-pull-requests).
- Dependency updates come from Dependabot ([ADR 0012](adr/0012-dependabot-instead-of-renovate.md)).
  Version updates (`.github/dependabot.yml`: Cargo, npm, GitHub Actions, Rust toolchain) run
  weekly and wait 7 days after a release (`cooldown`, the same as pnpm's `minimumReleaseAge`).
  Repository settings: Dependabot **alerts** and **security updates** are on; security updates
  skip the cooldown. If pnpm refuses a security fix younger than 7 days, add its exact versions
  to `minimumReleaseAgeExclude` with the advisory ID. `mise.toml` tools are bumped by hand.
- Merging several Dependabot PRs: merge **one at a time** and wait until CI on `main` is green
  before the next. Each npm PR regenerates `pnpm-lock.yaml` against the `main` it was opened
  on; git can merge two of them without a conflict and still produce a lockfile that
  `pnpm install --frozen-lockfile` rejects (`ERR_PNPM_LOCKFILE_MISSING_DEPENDENCY`). CI on `main`
  catches that, but a newer push cancels the running check, so merging quickly in a row hides
  it. If the remaining PRs then fail or conflict, comment `@dependabot rebase` on them instead of
  using "Update branch", which merges the lockfile textually again. To repair a broken lockfile:
  `pnpm install --no-frozen-lockfile`, check the diff only touches resolution entries, commit.
- CI builds use `line-tables-only` debug info (backtraces keep file:line) for faster compiles.
- Releases: see [`releases/README.md`](releases/README.md); every tag needs its notes file and a
  [`CHANGELOG.md`](../CHANGELOG.md) entry.
