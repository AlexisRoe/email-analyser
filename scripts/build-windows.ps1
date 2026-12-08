# Builds the Windows app (MSI + NSIS) from this checkout. Called by `just build-windows`.
# See docs/BUILDING.md.
param([switch]$AllowDirty)
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

if (-not $AllowDirty -and (git status --porcelain)) {
  throw "Working tree has uncommitted changes. Build a verified tag or pass -AllowDirty."
}
$tag = git describe --exact-match --tags 2>$null
if ($LASTEXITCODE -eq 0) {
  # EA_SKIP_TAG_VERIFY is for the release workflow only (the runner has no maintainer keys).
  if ($env:EA_SKIP_TAG_VERIFY -ne "1") {
    git verify-tag $tag; if ($LASTEXITCODE -ne 0) { throw "Tag $tag has no valid signature" }
  }
} else {
  Write-Warning "HEAD is not a release tag; you are building unreleased code."
}

$wantRust = (Select-String -Path rust-toolchain.toml -Pattern '^channel = "(.*)"').Matches[0].Groups[1].Value
$haveRust = (rustc --version).Split(" ")[1]
if ($haveRust -ne $wantRust) { throw "rustc $haveRust, expected $wantRust" }
$wantNode = (Select-String -Path mise.toml -Pattern '^node = "(.*)"').Matches[0].Groups[1].Value
$haveNode = (node --version).TrimStart("v")
if ($haveNode -ne $wantNode) { throw "node $haveNode, expected $wantNode (run: mise install)" }
$wantPnpm = (Select-String -Path mise.toml -Pattern '^pnpm = "(.*)"').Matches[0].Groups[1].Value
$havePnpm = (pnpm --version)
if ($havePnpm -ne $wantPnpm) { throw "pnpm $havePnpm, expected $wantPnpm (run: mise install)" }
cargo auditable --version *> $null
if ($LASTEXITCODE -ne 0) { throw "cargo-auditable is missing (run: mise install)" }

pnpm install --frozen-lockfile; if ($LASTEXITCODE -ne 0) { throw "pnpm install failed" }
cargo fetch --locked; if ($LASTEXITCODE -ne 0) { throw "cargo fetch failed" }
Set-Location apps/desktop
# cargo auditable embeds the dependency list in the binary (docs/BUILDING.md).
$runner = Join-Path $PSScriptRoot "cargo-auditable-runner.cmd"
pnpm tauri build --runner $runner -- --locked; if ($LASTEXITCODE -ne 0) { throw "build failed" }
Write-Host "done: see target/release/bundle/"
