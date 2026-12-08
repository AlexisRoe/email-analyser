// Git hooks (lefthook), cross-platform.
//   node scripts/git-hooks.mjs install  installs the hooks (root `prepare` script, `just setup`)
//   node scripts/git-hooks.mjs check    warns when they are missing (`just check`), never fails
// Both do nothing in CI (CI=true): CI runs every check itself and needs no hooks.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const HOOKS = ["pre-commit", "commit-msg", "pre-push"];
const mode = process.argv[2];

if (process.env.CI) {
  process.exit(0);
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

function installed() {
  let dir;
  try {
    dir = resolve(git("rev-parse", "--path-format=absolute", "--git-path", "hooks"));
  } catch {
    return null; // not a git checkout (e.g. a source tarball)
  }
  return HOOKS.filter((hook) => {
    try {
      return readFileSync(resolve(dir, hook), "utf8").includes("lefthook");
    } catch {
      return false;
    }
  });
}

if (mode === "install") {
  if (installed() === null) {
    console.log("git-hooks: not a git checkout, skipping hook install");
    process.exit(0);
  }
  // `lefthook` comes from node_modules/.bin: pnpm puts it on PATH for scripts.
  execFileSync("lefthook", ["install"], { stdio: "inherit", shell: process.platform === "win32" });
} else if (mode === "check") {
  const found = installed();
  if (found !== null && found.length < HOOKS.length) {
    const missing = HOOKS.filter((hook) => !found.includes(hook)).join(", ");
    console.warn(
      `\nWARNING: git hooks not installed (${missing}): commits and pushes are not checked locally.\n` +
        "         Fix: pnpm install (or: pnpm exec lefthook install)\n",
    );
  }
} else {
  console.error("usage: node scripts/git-hooks.mjs install|check");
  process.exit(2);
}
