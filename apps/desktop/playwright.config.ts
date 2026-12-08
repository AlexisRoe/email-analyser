import { defineConfig, devices } from "@playwright/test";

// UI tests in real browser engines against the mocked-IPC build (`just ui`).
// WebKit is included because Tauri uses WebKit on macOS, iPadOS and Linux.
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://localhost:5173" },
  webServer: { command: "pnpm dev:mock", url: "http://localhost:5173", reuseExistingServer: true },
  projects: [
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
});
