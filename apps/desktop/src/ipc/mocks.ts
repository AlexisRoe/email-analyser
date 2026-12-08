// Mocked IPC for `just ui` (UI in a plain browser) and Playwright. Never bundled in production:
// main.tsx imports it only when `import.meta.env.EA_MOCK_IPC` is true (vite --mode mock).
import { mockCommands } from "./bindings";

export function installMocks(): void {
  mockCommands({
    appInfo: () => ({ app_version: "0.1.0-mock", engine_version: "0.1.0", rules_version: 0 }),
    importMessages: () => [],
    listMessages: () => [],
  });
}
