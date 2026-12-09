import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/ipc/bindings.ts",
        "src/ipc/mocks.ts",
        // Generated shadcn primitives (docs/agents/ui-components.md): behaviour is tested via the app components that use them.
        "src/components/ui/**",
        "src/**/*.test.{ts,tsx}",
        "src/main.tsx",
        "src/test-utils.tsx",
      ],
      // Set just below the measured values; raise them as tests are added (docs/dev-setup.md).
      thresholds: {
        lines: 75,
        functions: 63,
        branches: 88,
        statements: 76,
        // The email iframe is a security boundary: every line, branch and function is tested.
        "src/sandbox/**": { 100: true },
      },
    },
  },
});
