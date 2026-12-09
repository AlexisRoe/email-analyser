import { fileURLToPath } from "node:url";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Tauri expects a fixed port and must not open a browser or listen on the network.
export default defineConfig(({ mode }) => ({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  clearScreen: false,
  define: {
    // `just ui` runs the UI in a plain browser with mocked IPC (see src/ipc/mocks.ts).
    "import.meta.env.EA_MOCK_IPC": JSON.stringify(mode === "mock"),
  },
  server: {
    port: 5173,
    strictPort: true,
    host: "localhost",
    watch: { ignored: ["**/src-tauri/**"] },
  },
  build: {
    target: ["es2023", "safari17"],
    sourcemap: false,
    // No inline assets: keeps the CSP free of data: script/style sources.
    assetsInlineLimit: 0,
  },
}));
