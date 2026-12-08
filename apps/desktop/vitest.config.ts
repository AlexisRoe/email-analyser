import { defineConfig } from "vitest/config";

export default defineConfig({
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
        "src/**/*.test.{ts,tsx}",
        "src/main.tsx",
      ],
      // Set just below the measured values; raise them as tests are added (docs/dev-setup.md).
      thresholds: {
        lines: 9,
        functions: 8,
        branches: 0,
        statements: 9,
        // The email iframe is a security boundary: every line, branch and function is tested.
        "src/sandbox/**": { 100: true },
      },
    },
  },
});
