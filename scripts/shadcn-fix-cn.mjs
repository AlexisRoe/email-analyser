// After `shadcn add` (run from apps/desktop): point `cn` imports back at `@/lib/utils` and
// remove the third-party `cn` package the shadcn 4.x CLI adds. Keeps the dependency set reviewed.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

for (const dir of ["src/components/ui", "src/hooks", "src/lib"]) {
  let files;
  try {
    files = readdirSync(dir);
  } catch {
    continue;
  }
  for (const name of files.filter((f) => /\.tsx?$/.test(f))) {
    const path = join(dir, name);
    const src = readFileSync(path, "utf8");
    const fixed = src.replace(/from\s+(["'])cn\1/g, 'from "@/lib/utils"');
    if (fixed !== src) writeFileSync(path, fixed);
  }
}

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
if (pkg.dependencies?.cn || pkg.devDependencies?.cn) {
  execFileSync("pnpm", ["remove", "cn"], { stdio: "inherit" });
}
