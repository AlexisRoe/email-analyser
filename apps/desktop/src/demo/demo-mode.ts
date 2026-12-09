const KEY = "ea.demo";

/** `just ui` (vite --mode mock): demo is the only backend there is, so it cannot be switched off. */
export function isDemoForced(): boolean {
  // Vite inlines a boolean; `String` keeps this correct if a test stubs it as text.
  return String(import.meta.env.EA_MOCK_IPC) === "true";
}

export function isDemoEnabled(): boolean {
  if (isDemoForced()) return true;
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setDemoEnabled(on: boolean): void {
  try {
    if (on) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    // Storage unavailable: demo stays off.
  }
}

/** The IPC backend is chosen once at start-up, so switching needs a reload (which also resets demo data). */
export function reloadApp(): void {
  window.location.reload();
}
