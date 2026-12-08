/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** True when the UI runs in a browser with mocked IPC (`just ui`). */
  readonly EA_MOCK_IPC: boolean;
}
