import { create } from "zustand";
import { isTheme, type Theme } from "@/lib/theme";

const KEY = "ea-theme";

function read(): Theme {
  try {
    const v = localStorage.getItem(KEY);
    return isTheme(v) ? v : "system";
  } catch {
    return "system";
  }
}

/** Resolves `system` through the OS setting. */
export function resolveDark(theme: Theme): boolean {
  return (
    theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches)
  );
}

/** Toggles `.dark` on <html>. */
export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", resolveDark(theme));
}

type ThemeState = { theme: Theme; setTheme: (theme: Theme) => void };

/** Theme choice, persisted in localStorage (UI preference only, no data). */
export const useThemeStore = create<ThemeState>((set) => ({
  theme: read(),
  setTheme: (theme) => {
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      // Storage unavailable: the choice lasts for this session only.
    }
    applyTheme(theme);
    set({ theme });
  },
}));
