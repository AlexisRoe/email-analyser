# Building Email Analyser from source

There are no downloadable binaries: you build the app yourself from a verified release tag.

## 1. Prerequisites

Install `git`, [`mise`](https://mise.jdx.dev), [`rustup`](https://rustup.rs) and the native
prerequisites for your OS listed in [`dev-setup.md`](dev-setup.md#prerequisites-per-os).

## 2. Get and verify the source

```bash
git clone https://github.com/AlexisRoe/email-analyser.git && cd email-analyser
git fetch --tags
git verify-tag vX.Y.Z        # must report a good signature from the maintainer key
git checkout vX.Y.Z
```

Compare the release's `SHA256SUMS` and build attestations on GitHub if you want to check the
source archive (`gh attestation verify <file> --repo AlexisRoe/email-analyser`).

## 3. Build

```bash
mise trust && mise install
just build                   # picks build-macos / build-linux / build-windows
```

Each build script refuses to run on a dirty tree (override: `--allow-dirty`), verifies the
signed tag, checks the pinned Rust/Node/pnpm versions and installs from lockfiles only.

| Platform | Command | Output | Signing |
| --- | --- | --- | --- |
| Windows | `just build-windows` | MSI + NSIS installer | unsigned (locally built files carry no download mark) |
| macOS | `just build-macos` | `.app` + `.dmg` | ad-hoc |
| Linux | `just build-linux` | AppImage, `.deb`, `.rpm` | none |
| iPadOS | `just build-ipad` | — | **not available yet** |

Outputs land in `target/release/bundle/`.

The build scripts compile through [`cargo auditable`](https://github.com/rust-secure-code/cargo-auditable)
(installed by `mise install`), which embeds the exact list of crates (names, versions, sources)
into the executable as a few KB of compressed JSON. It has no effect at runtime.

### Check your binary for vulnerable crates

Months after a build you can check it against the current RustSec advisories, without
the source or the lockfile:

```bash
cargo install cargo-audit --locked   # once
cargo audit bin target/release/email-analyser-app            # Linux
cargo audit bin "target/release/bundle/macos/Email Analyser.app/Contents/MacOS/email-analyser-app"
cargo audit bin target\release\email-analyser-app.exe        # Windows
```

Trivy, Grype and osv-scanner read the same data. The CycloneDX SBOMs attached to each release
describe the source tree; the embedded list describes the exact binary you built.

## 4. Updating

`git fetch --tags`, verify and check out the new tag, run `just build` again.

## 5. Connecting mail accounts (bring your own OAuth app)

No shared OAuth app is distributed; each user registers their own. Step-by-step guides follow
with the implementation. In short:

- **Gmail:** create a Google Cloud project, enable the Gmail API, create an OAuth client of type
  "Desktop app", paste the client ID into Settings. Scope: `gmail.readonly`. Projects in
  "Testing" status get refresh tokens that expire after 7 days; you will be asked to sign in again.
- **Microsoft 365 / Outlook.com:** register a public-client app in Microsoft Entra (personal and
  work accounts), add the redirect URI shown in Settings, paste the client ID. Scopes:
  `Mail.Read`, `offline_access`.

## 6. VirusTotal (optional)

Paste your personal API key under Settings → Integrations. Read the warning: everything you look
up is added to VirusTotal's dataset. Only attachment hashes and registered link domains are looked
up automatically; full URLs and uploads only when you ask.
