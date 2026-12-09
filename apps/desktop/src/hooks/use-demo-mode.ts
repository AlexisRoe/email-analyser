import { isDemoEnabled, isDemoForced, reloadApp, setDemoEnabled } from "@/demo/demo-mode";

/** Demo mode state. The backend is picked at start-up, so switching reloads the app. */
export function useDemoMode() {
  return {
    enabled: isDemoEnabled(),
    /** Browser preview (`just ui`): demo is the only backend, so it cannot be switched off. */
    locked: isDemoForced(),
    setEnabled: (on: boolean) => {
      setDemoEnabled(on);
      reloadApp();
    },
  };
}
