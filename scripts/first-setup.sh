#!/usr/bin/env bash
# First-time setup check for local development (macOS and Linux).
#
# Checks every tool and setup step needed to run the app locally and to work with GitHub,
# lists what it found, and prints the command that fixes each gap. At the end it offers to run
# the missing steps in the right order, showing each command before it runs it, followed by
# `just check` and `just test` to prove the setup works.
#
# Usage: bash scripts/first-setup.sh [--check | --yes]
#   --check  only report; exit 1 if something required is missing
#   --yes    run the steps without asking
set -o pipefail

usage() { sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; }

MODE=ask
for arg in "$@"; do
  case "$arg" in
    --check) MODE=check ;;
    --yes | -y) MODE=yes ;;
    -h | --help) usage; exit 0 ;;
    *) echo "unknown argument: $arg" >&2; usage >&2; exit 2 ;;
  esac
done

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1

OS="$(uname -s)"
case "$OS" in
  Darwin | Linux) ;;
  *)
    echo "This script supports macOS and Linux. On Windows follow docs/dev-setup.md." >&2
    exit 2
    ;;
esac

# Tools installed during this run must be found by later steps, even before the shell is
# restarted: mise's curl installer uses ~/.local/bin, rustup uses ~/.cargo/bin.
ORIG_PATH="$PATH"
export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"

if [[ -t 1 && -z "${NO_COLOR:-}" ]]; then
  GREEN=$'\e[32m' RED=$'\e[31m' YELLOW=$'\e[33m' DIM=$'\e[2m' BOLD=$'\e[1m' RESET=$'\e[0m'
else
  GREEN='' RED='' YELLOW='' DIM='' BOLD='' RESET=''
fi

# Planned steps, in execution order.
STEP_DESC=()
STEP_CMD=()
STEP_STOP=() # 1: stop after this step (it needs the user, e.g. a GUI installer)
MANUAL=()    # things only the user can do
MISSING=0

add_step() {
  local i
  for i in "${!STEP_CMD[@]}"; do [[ "${STEP_CMD[$i]}" == "$2" ]] && return 0; done
  STEP_DESC+=("$1")
  STEP_CMD+=("$2")
  STEP_STOP+=("${3:-0}")
}

section() { printf '\n%s%s%s\n' "$BOLD" "$1" "$RESET"; }
ok() { printf '  %s✓%s %-30s %s\n' "$GREEN" "$RESET" "$1" "$2"; }
# missing NAME DETAIL STEP_DESCRIPTION COMMAND [STOP]
missing() {
  printf '  %s✗%s %-30s %s\n' "$RED" "$RESET" "$1" "$2"
  printf '      %sfix:%s %s\n' "$DIM" "$RESET" "$4"
  add_step "$3" "$4" "${5:-0}"
  MISSING=$((MISSING + 1))
}
# manual NAME DETAIL COMMAND: required, but only the user can do it
manual() {
  printf '  %s!%s %-30s %s\n' "$YELLOW" "$RESET" "$1" "$2"
  printf '      %sdo it yourself:%s %s\n' "$DIM" "$RESET" "$3"
  MANUAL+=("$1: $3")
}
# optional NAME DETAIL COMMAND: only needed for some tasks; never run automatically
optional() {
  printf '  %s-%s %-30s %s\n' "$DIM" "$RESET" "$1" "$2"
  printf '      %soptional:%s %s\n' "$DIM" "$RESET" "$3"
}
on_path() { [[ ":$ORIG_PATH:" == *":$1:"* ]]; }

# RC_FILE is shown to the user and used in commands, so it keeps the literal "~".
shell_name="$(basename "${SHELL:-bash}")"
# shellcheck disable=SC2088
case "$shell_name" in
  zsh) RC_FILE="~/.zshrc" RC_ALL=(.zshrc .zprofile .zshenv) ;;
  bash) RC_FILE="~/.bashrc" RC_ALL=(.bashrc .bash_profile .profile) ;;
  fish) RC_FILE="~/.config/fish/config.fish" RC_ALL=(.config/fish/config.fish) ;;
  *) RC_FILE="" RC_ALL=() ;;
esac
# in_rc PATTERN: the user's shell startup files already contain PATTERN
in_rc() {
  local f
  local dir="$HOME"
  [[ "$shell_name" == zsh ]] && dir="${ZDOTDIR:-$HOME}"
  for f in "${RC_ALL[@]}"; do grep -qs -- "$1" "$dir/$f" && return 0; done
  if [[ "$shell_name" == fish ]]; then
    for f in "$HOME"/.config/fish/conf.d/*.fish; do grep -qs -- "$1" "$f" && return 0; done
  fi
  return 1
}

# Ask the user's shell what a new terminal sees, instead of guessing from startup files: setups
# sourced from other files, oh-my-zsh custom/, fish conf.d, or shims added by /etc/zprofile or
# Homebrew are all found this way. The shell starts as login + interactive with a clean
# environment, so this script's own PATH (or an IDE's or agent's) does not leak into the answer.
# Sets PROBE_OK=1 and PROBE_MISE_SHELL, PROBE_CARGO, PROBE_NODE, PROBE_PATH; otherwise PROBE_OK=0
# and PROBE_FAIL says why, and the callers fall back to searching the startup files.
PROBE_OK=0 PROBE_FAIL='' PROBE_MISE_SHELL='' PROBE_CARGO='' PROBE_NODE='' PROBE_PATH=''
PROBE_TIMEOUT=5 # seconds; slow prompts and plugin managers exist
probe_shell() {
  local shell_path="${SHELL:-}" script out pid i line
  case "$shell_name" in
    zsh | bash)
      # shellcheck disable=SC2016 # expanded by the probed shell
      script='printf "__probe__ %s=%s\n" MISE_SHELL "${MISE_SHELL:-}" CARGO "$(command -v cargo)" NODE "$(command -v node)" PATH "$PATH"'
      ;;
    fish)
      # shellcheck disable=SC2016 # expanded by the probed shell
      script='set -l c (command -v cargo); set -l n (command -v node); printf "__probe__ %s=%s\n" MISE_SHELL "$MISE_SHELL" CARGO "$c" NODE "$n" PATH (string join : $PATH)'
      ;;
    *) PROBE_FAIL="unknown shell $shell_name" && return 1 ;;
  esac
  [[ -x "$shell_path" ]] || { PROBE_FAIL="\$SHELL ($shell_path) is not executable" && return 1; }

  local env_args=("HOME=$HOME" "SHELL=$shell_path" "TERM=${TERM:-dumb}"
    "PATH=/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin")
  [[ -n "${USER:-}" ]] && env_args+=("USER=$USER" "LOGNAME=${LOGNAME:-$USER}")
  [[ -n "${LANG:-}" ]] && env_args+=("LANG=$LANG")
  [[ -n "${ZDOTDIR:-}" ]] && env_args+=("ZDOTDIR=$ZDOTDIR")

  out="$(mktemp)" || { PROBE_FAIL="mktemp failed" && return 1; }
  env -i "${env_args[@]}" "$shell_path" -ilc "$script" </dev/null >"$out" 2>/dev/null &
  pid=$!
  for ((i = 0; i < PROBE_TIMEOUT * 10; i++)); do
    kill -0 "$pid" 2>/dev/null || break
    sleep 0.1
  done
  if kill -0 "$pid" 2>/dev/null; then
    kill -KILL "$pid" 2>/dev/null # interactive shells ignore SIGTERM
    { wait "$pid"; } 2>/dev/null
    rm -f "$out"
    PROBE_FAIL="$shell_name did not start within ${PROBE_TIMEOUT} s"
    return 1
  fi
  { wait "$pid"; } 2>/dev/null
  # Startup files may print banners; only lines with the marker count.
  while IFS= read -r line; do
    case "$line" in
      *"__probe__ MISE_SHELL="*) PROBE_MISE_SHELL="${line#*__probe__ MISE_SHELL=}" ;;
      *"__probe__ CARGO="*) PROBE_CARGO="${line#*__probe__ CARGO=}" ;;
      *"__probe__ NODE="*) PROBE_NODE="${line#*__probe__ NODE=}" ;;
      *"__probe__ PATH="*) PROBE_PATH="${line#*__probe__ PATH=}" ;;
    esac
  done <"$out"
  rm -f "$out"
  [[ -n "$PROBE_PATH" ]] || { PROBE_FAIL="$shell_name -ilc printed nothing" && return 1; }
  PROBE_OK=1
}
probe_shell

# append_once FILE PATTERN LINE: command that appends LINE to FILE unless FILE already contains
# PATTERN, so running the fix (or this script) twice never adds it twice. Valid in sh and fish.
append_once() { printf "grep -qs '%s' %s || echo '%s' >> %s" "$2" "$1" "$3" "$1"; }
has_brew=0
command -v brew >/dev/null 2>&1 && has_brew=1

printf '%sEmail Analyser: local setup check%s (%s %s, shell %s)\n' "$BOLD" "$RESET" "$OS" "$(uname -m)" "$shell_name"

# --- Native build tools --------------------------------------------------------------------
section "Native build tools"
if [[ "$OS" == Darwin ]]; then
  if clt="$(xcode-select -p 2>/dev/null)"; then
    ok "Xcode command line tools" "$clt"
  else
    missing "Xcode command line tools" "not installed" \
      "Install the Xcode command line tools (opens an installer window; rerun this script when it has finished)" \
      "xcode-select --install" 1
  fi
else
  apt_packages="libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev build-essential pkg-config curl"
  libs_missing=()
  command -v cc >/dev/null 2>&1 || libs_missing+=("C compiler")
  command -v curl >/dev/null 2>&1 || libs_missing+=("curl")
  if command -v pkg-config >/dev/null 2>&1; then
    for lib in webkit2gtk-4.1 ayatana-appindicator3-0.1 librsvg-2.0; do
      pkg-config --exists "$lib" || libs_missing+=("$lib")
    done
  else
    libs_missing+=("pkg-config")
  fi
  if [[ ${#libs_missing[@]} -eq 0 ]]; then
    ok "Tauri system libraries" "webkit2gtk-4.1, ayatana-appindicator, librsvg, cc, curl"
  elif command -v apt-get >/dev/null 2>&1; then
    missing "Tauri system libraries" "missing: ${libs_missing[*]}" \
      "Install the Tauri system libraries with apt (asks for your sudo password)" \
      "sudo apt-get update && sudo apt-get install -y $apt_packages"
  else
    manual "Tauri system libraries" "missing: ${libs_missing[*]}" \
      "install your distribution's packages for: $apt_packages (see docs/dev-setup.md)"
  fi
fi
ok "git" "$(git --version | awk '{print $3}')"

# --- mise (Node, pnpm, just, gitleaks, zizmor, cargo tools) --------------------------------
section "Toolchain manager: mise (pins in mise.toml)"
mise_ok=0
if command -v mise >/dev/null 2>&1; then
  mise_ok=1
  mise_path="$(command -v mise)"
  ok "mise" "$(mise --version 2>/dev/null | awk '{print $1}')  ($mise_path)"
  mise_cmd=mise
  on_path "$(dirname "$mise_path")" || mise_cmd="$mise_path"
elif [[ "$OS" == Darwin && $has_brew -eq 1 ]]; then
  missing "mise" "not installed" "Install mise with Homebrew" "brew install mise"
  mise_cmd=mise
else
  missing "mise" "not installed" "Install mise with its official installer (to ~/.local/bin)" \
    "curl -fsSL https://mise.run | sh"
  # shellcheck disable=SC2088 # expanded by the shell that reads the rc file
  mise_cmd="~/.local/bin/mise"
  on_path "$HOME/.local/bin" && mise_cmd=mise
fi

# Activation makes the pinned tools available in every new terminal in this repo.
mise_how=''
if [[ $PROBE_OK -eq 1 ]]; then
  if [[ -n "$PROBE_MISE_SHELL" ]]; then
    mise_how="$shell_name (mise activate)"
  elif [[ ":$PROBE_PATH:" == *"/mise/shims:"* ]]; then
    mise_how="$shell_name (shims)"
  elif [[ "$PROBE_NODE" == */mise/installs/* || "$PROBE_NODE" == */mise/shims/* ]]; then
    mise_how="$shell_name (node from mise: $PROBE_NODE)"
  fi
else
  # Fallback: this process's environment, then the startup files.
  if [[ -n "${MISE_SHELL:-}" || ":$ORIG_PATH:" == *"/mise/shims:"* ]]; then
    mise_how="${MISE_SHELL:-shims} (this terminal; $PROBE_FAIL)"
  elif in_rc 'mise activate'; then
    mise_how="found in your shell profile ($PROBE_FAIL)"
  fi
fi
if [[ "$shell_name" == fish ]]; then
  mise_fix="mkdir -p ~/.config/fish; $(append_once "$RC_FILE" 'mise activate' "$mise_cmd activate fish | source")"
else
  mise_fix="$(append_once "$RC_FILE" 'mise activate' "eval \"\$($mise_cmd activate $shell_name)\"")"
fi
if [[ -n "$mise_how" ]]; then
  ok "mise active in your shell" "$mise_how"
elif [[ -z "$RC_FILE" ]]; then
  manual "mise active in your shell" "unknown shell $shell_name" \
    "see https://mise.jdx.dev/getting-started.html#activate-mise"
elif in_rc 'mise activate'; then
  # The line exists but does not work (e.g. mise is not on PATH yet where it runs); appending
  # another one would not help.
  manual "mise active in your shell" "'mise activate' is in your shell profile, but a new $shell_name does not run it" \
    "check that line; mise must be on PATH before it (or use the full path: ${mise_path:-~/.local/bin/mise})"
else
  missing "mise active in your shell" "a new $shell_name does not activate mise" \
    "Activate mise in $RC_FILE (takes effect in new terminals)" "$mise_fix"
fi

# mise's pipx backend (zizmor) runs through uv or pipx.
if command -v uv >/dev/null 2>&1; then
  ok "uv (for pipx:zizmor)" "$(uv --version 2>/dev/null | awk '{print $2}')"
elif command -v pipx >/dev/null 2>&1; then
  ok "pipx (for pipx:zizmor)" "$(pipx --version 2>/dev/null)"
elif [[ "$OS" == Darwin && $has_brew -eq 1 ]]; then
  missing "uv (for pipx:zizmor)" "neither uv nor pipx found" "Install uv with Homebrew" "brew install uv"
else
  missing "uv (for pipx:zizmor)" "neither uv nor pipx found" "Install uv globally through mise" \
    "mise use --global uv@latest"
fi

trusted=0
if [[ $mise_ok -eq 1 ]]; then
  trust_state="$(mise trust --show 2>/dev/null)"
  if [[ "$trust_state" == *untrusted* || -z "$trust_state" ]]; then
    missing "mise.toml trusted" "not trusted yet" "Trust this repository's mise.toml" "mise trust"
  else
    trusted=1
    ok "mise.toml trusted" ""
  fi
else
  missing "mise.toml trusted" "needs mise" "Trust this repository's mise.toml" "mise trust"
fi

if [[ $trusted -eq 1 ]]; then
  tools_missing=0
  while read -r name version state _; do
    [[ -z "$name" ]] && continue
    short="${name##*[:/]}" # github:mozilla/cargo-vet -> cargo-vet, pipx:zizmor -> zizmor
    if [[ "$state" == "(missing)" ]]; then
      printf '  %s✗%s %-30s %s\n' "$RED" "$RESET" "$short" "$version not installed"
      tools_missing=1
    else
      ok "$short" "$version"
    fi
  done < <(mise ls --current 2>/dev/null)
  if [[ $tools_missing -eq 1 ]]; then
    printf '      %sfix:%s %s\n' "$DIM" "$RESET" "mise install"
    add_step "Install the pinned tools from mise.toml" "mise install"
    MISSING=$((MISSING + 1))
  fi
else
  missing "pinned tools (node, pnpm, just, …)" "checked after mise trust" \
    "Install the pinned tools from mise.toml" "mise install"
fi

# --- Rust ----------------------------------------------------------------------------------
section "Rust (pin in rust-toolchain.toml)"
want_rust="$(sed -n 's/^channel = "\(.*\)"/\1/p' rust-toolchain.toml)"
toolchain_cmd="rustup toolchain install $want_rust --profile minimal --component rustfmt --component clippy"
rust_ok=0
if command -v rustup >/dev/null 2>&1; then
  ok "rustup" "$(rustup --version 2>/dev/null | awk '{print $2}')  ($(command -v rustup))"
  rustup_dir="$(dirname "$(command -v rustup)")"
  if [[ -z "$RC_FILE" ]]; then
    cargo_fix="add $rustup_dir to PATH in your shell profile"
  elif [[ ! -f "$HOME/.cargo/env" ]]; then
    cargo_fix="add $rustup_dir to PATH in $RC_FILE"
  elif [[ "$shell_name" == fish ]]; then
    # shellcheck disable=SC2016 # expanded by the shell that reads the rc file
    cargo_fix="$(append_once "$RC_FILE" '.cargo/env' 'source "$HOME/.cargo/env.fish"')"
  else
    # shellcheck disable=SC2016 # expanded by the shell that reads the rc file
    cargo_fix="$(append_once "$RC_FILE" '.cargo/env' '. "$HOME/.cargo/env"')"
  fi
  if [[ $PROBE_OK -eq 1 ]]; then
    if [[ -z "$PROBE_CARGO" ]]; then
      manual "cargo on your PATH" "a new $shell_name does not find cargo" "$cargo_fix"
    elif [[ "$(dirname "$PROBE_CARGO")" == "$rustup_dir" || "$PROBE_CARGO" == */.cargo/bin/cargo ||
      (-L "$PROBE_CARGO" && "$(readlink "$PROBE_CARGO")" == *rustup*) ]]; then
      ok "cargo on your PATH" "$shell_name ($PROBE_CARGO)"
    else
      manual "cargo on your PATH" "a new $shell_name uses $PROBE_CARGO, not rustup's" \
        "put $rustup_dir before $(dirname "$PROBE_CARGO") on PATH in ${RC_FILE:-your shell profile}"
    fi
  elif on_path "$rustup_dir"; then
    ok "cargo on your PATH" "$rustup_dir (this terminal; $PROBE_FAIL)"
  elif in_rc '.cargo'; then
    ok "cargo on your PATH" "found in your shell profile ($PROBE_FAIL)"
  else
    manual "cargo on your PATH" "$rustup_dir is not on PATH" "$cargo_fix"
  fi
  if rustup toolchain list 2>/dev/null | grep -q "^${want_rust}-"; then
    installed="$(rustup component list --toolchain "$want_rust" --installed 2>/dev/null)"
    if [[ "$installed" == *rustfmt* && "$installed" == *clippy* ]]; then
      rust_ok=1
      ok "toolchain $want_rust" "with rustfmt, clippy"
    else
      missing "toolchain $want_rust" "rustfmt or clippy missing" "Add rustfmt and clippy" \
        "rustup component add rustfmt clippy --toolchain $want_rust"
    fi
  else
    missing "toolchain $want_rust" "not installed" "Install the pinned Rust toolchain" "$toolchain_cmd"
  fi
else
  if command -v rustc >/dev/null 2>&1; then
    manual "rustc without rustup" "$(command -v rustc) cannot follow rust-toolchain.toml" \
      "remove it (e.g. brew uninstall rust) so rustup's rustc is used"
  fi
  missing "rustup" "not installed" \
    "Install rustup (official installer; adds ~/.cargo/bin to your shell profile)" \
    "curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal --default-toolchain none"
  missing "toolchain $want_rust" "needs rustup" "Install the pinned Rust toolchain" "$toolchain_cmd"
fi

# --- GitHub --------------------------------------------------------------------------------
section "GitHub"
if command -v gh >/dev/null 2>&1; then
  ok "gh (GitHub CLI)" "$(gh --version | awk 'NR==1{print $3}')"
  if gh auth status >/dev/null 2>&1; then
    ok "gh logged in" "$(gh auth status 2>&1 | sed -n 's/.*account \([^ ]*\).*/\1/p' | head -1)"
  else
    missing "gh logged in" "not logged in" "Log in to GitHub (interactive, opens the browser)" "gh auth login"
  fi
else
  if [[ "$OS" == Darwin && $has_brew -eq 1 ]]; then
    missing "gh (GitHub CLI)" "not installed" "Install the GitHub CLI with Homebrew" "brew install gh"
  else
    missing "gh (GitHub CLI)" "not installed" "Install the GitHub CLI globally through mise" \
      "mise use --global gh@latest"
  fi
  missing "gh logged in" "needs gh" "Log in to GitHub (interactive, opens the browser)" "gh auth login"
fi

origin="$(git remote get-url origin 2>/dev/null)"
if [[ "$origin" == *github.com* ]]; then
  ok "git remote origin" "$origin"
else
  manual "git remote origin" "${origin:-not set}" \
    "git remote add origin git@github.com:AlexisRoe/email-analyser.git"
fi

git_name="$(git config user.name)"
if [[ -n "$git_name" && -n "$(git config user.email)" ]]; then
  ok "git identity" "$git_name"
else
  manual "git identity" "user.name or user.email not set" \
    "git config --global user.name \"Your Name\" && git config --global user.email \"you@example.com\""
fi

if [[ -n "$(git config user.signingkey)" ]]; then
  ok "git signing key" "$(git config gpg.format || echo openpgp)"
else
  optional "git signing key" "not set (only maintainers signing release tags need it)" \
    "git config --global gpg.format ssh && git config --global user.signingkey ~/.ssh/id_ed25519.pub"
fi

# --- Project dependencies and hooks --------------------------------------------------------
section "Project"
if [[ ! -f node_modules/.modules.yaml || ! -d apps/desktop/node_modules ]]; then
  missing "npm dependencies" "not installed" "Install npm dependencies from the lockfile" \
    "mise exec -- pnpm install --frozen-lockfile"
elif ! cmp -s pnpm-lock.yaml node_modules/.pnpm/lock.yaml; then
  missing "npm dependencies" "differ from pnpm-lock.yaml" "Install npm dependencies from the lockfile" \
    "mise exec -- pnpm install --frozen-lockfile"
else
  ok "npm dependencies" "node_modules matches pnpm-lock.yaml"
fi

if [[ $rust_ok -eq 1 ]] && cargo metadata --locked --offline --format-version 1 >/dev/null 2>&1; then
  ok "Rust dependencies" "fetched for Cargo.lock"
else
  missing "Rust dependencies" "not fetched" "Download the Rust dependencies from Cargo.lock" \
    "cargo fetch --locked"
fi

hooks_dir="$(git rev-parse --git-path hooks)"
if grep -qs lefthook "$hooks_dir/pre-commit" && grep -qs lefthook "$hooks_dir/commit-msg" &&
  grep -qs lefthook "$hooks_dir/pre-push"; then
  ok "git hooks (lefthook)" "pre-commit, commit-msg, pre-push"
else
  missing "git hooks (lefthook)" "not installed" "Install the git hooks (format + lint on commit, message format, just check and tests on push)" \
    "mise exec -- pnpm exec lefthook install"
fi

# --- Optional extras -----------------------------------------------------------------------
section "Optional"
pw_cache="$HOME/.cache/ms-playwright"
[[ "$OS" == Darwin ]] && pw_cache="$HOME/Library/Caches/ms-playwright"
if compgen -G "$pw_cache/chromium-*" >/dev/null && compgen -G "$pw_cache/webkit-*" >/dev/null; then
  ok "Playwright browsers" "chromium, webkit (for just e2e)"
else
  optional "Playwright browsers" "for just e2e" \
    "cd apps/desktop && mise exec -- pnpm exec playwright install chromium webkit"
fi
if command -v rustup >/dev/null 2>&1 && rustup toolchain list 2>/dev/null | grep -q '^nightly' &&
  command -v cargo-fuzz >/dev/null 2>&1; then
  ok "nightly + cargo-fuzz" "for just fuzz"
else
  optional "nightly + cargo-fuzz" "for just fuzz" \
    "rustup toolchain install nightly --profile minimal && cargo install cargo-fuzz --locked"
fi

# --- Plan ----------------------------------------------------------------------------------
fix_count=${#STEP_CMD[@]}
add_step "Verify: lint, types, clippy, cargo-deny, engine deps, bindings, secrets" "mise exec -- just check"
add_step "Verify: Rust and UI unit tests" "mise exec -- just test"

section "Summary"
if [[ $fix_count -eq 0 ]]; then
  printf '  Everything required is installed.\n'
else
  printf '  %d item(s) missing, fixable with %d step(s).\n' "$MISSING" "$fix_count"
fi
if [[ ${#MANUAL[@]} -gt 0 ]]; then
  printf '  %d item(s) you have to do yourself:\n' "${#MANUAL[@]}"
  for m in "${MANUAL[@]}"; do printf '    %s!%s %s\n' "$YELLOW" "$RESET" "$m"; done
fi

if [[ "$MODE" == check ]]; then
  [[ $fix_count -eq 0 && ${#MANUAL[@]} -eq 0 ]] && exit 0
  exit 1
fi

section "Plan (in this order)"
for i in "${!STEP_CMD[@]}"; do
  printf '  %2d. %s\n      %s$ %s%s\n' "$((i + 1))" "${STEP_DESC[$i]}" "$DIM" "${STEP_CMD[$i]}" "$RESET"
done
echo

if [[ "$MODE" == ask ]]; then
  if [[ ! -r /dev/tty ]]; then
    echo "No terminal to ask on. Run the commands above yourself, or rerun with --yes."
    exit 1
  fi
  read -r -p "Run these ${#STEP_CMD[@]} steps now? [y/N] " answer </dev/tty
  if [[ ! "$answer" =~ ^[Yy]([Ee][Ss])?$ ]]; then
    echo "Nothing changed. Run the commands above yourself, or rerun this script later."
    exit 0
  fi
fi

total=${#STEP_CMD[@]}
for i in "${!STEP_CMD[@]}"; do
  printf '\n%s[%d/%d] %s%s\n' "$BOLD" "$((i + 1))" "$total" "${STEP_DESC[$i]}" "$RESET"
  printf '  running: %s\n\n' "${STEP_CMD[$i]}"
  # ~ in the displayed commands must expand, so run them through a shell exactly as shown.
  if ! bash -c "${STEP_CMD[$i]}"; then
    printf '\n%sStep %d failed:%s %s\n' "$RED" "$((i + 1))" "$RESET" "${STEP_CMD[$i]}"
    echo "Fix the error above, then rerun: bash scripts/first-setup.sh"
    exit 1
  fi
  if [[ "${STEP_STOP[$i]}" == 1 ]]; then
    printf '\nFinish the step above, then rerun: bash scripts/first-setup.sh\n'
    exit 0
  fi
done

printf '\n%sLocal setup is complete and verified.%s\n' "$GREEN" "$RESET"
echo "Open a new terminal so your shell picks up mise and cargo, then: just dev"
if [[ ${#MANUAL[@]} -gt 0 ]]; then
  echo "Still to do yourself:"
  for m in "${MANUAL[@]}"; do printf '  %s\n' "$m"; done
fi
