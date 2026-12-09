import { useEffect } from "react";
import type { Theme } from "@/lib/theme";
import { applyTheme, useThemeStore } from "./use-theme-store";

/** Current theme + setter; keeps `.dark` in sync, also when the OS setting changes (`system`). */
export function useTheme(): { theme: Theme; setTheme: (theme: Theme) => void } {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  useEffect(() => {
    applyTheme(theme);
    if (theme !== "system") return;
    const query = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [theme]);
  return { theme, setTheme };
}
