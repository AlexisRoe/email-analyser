// Demo backend: every command answers from in-memory fixtures (src/demo). Used by `just ui`
// (vite --mode mock) and, when the user switches demo on, by the packaged app. In the packaged
// app the choice is made once at start-up (main.tsx) and replaces the Tauri bridge, so demo
// never reaches the real backend or storage.
import { createDemoBackend } from "@/demo/backend";
import { mockCommands } from "./bindings";

export function installMocks(): void {
  mockCommands(createDemoBackend());
}
