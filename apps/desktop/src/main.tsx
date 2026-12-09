import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { isDemoEnabled } from "./demo/demo-mode";
import "./styles.css";

async function start() {
  // Demo: `just ui` (always) or switched on in Settings. Chosen once here; changing it reloads.
  if (isDemoEnabled()) {
    const { installMocks } = await import("./ipc/mocks");
    installMocks();
  }
  const root = document.getElementById("root");
  if (!root) throw new Error("#root missing");
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void start();
