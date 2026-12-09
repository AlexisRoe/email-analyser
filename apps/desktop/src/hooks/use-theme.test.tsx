import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { mockMatchMedia } from "@/test-utils";
import { useTheme } from "./use-theme";
import { useThemeStore } from "./use-theme-store";

const isDark = () => document.documentElement.classList.contains("dark");

beforeEach(() => {
  localStorage.clear();
  useThemeStore.setState({ theme: "system" });
});
afterEach(() => document.documentElement.classList.remove("dark"));

test("system follows the OS setting, also when it changes", () => {
  const os = mockMatchMedia(true);
  renderHook(() => useTheme());
  expect(isDark()).toBe(true);
  act(() => os.setDark(false));
  expect(isDark()).toBe(false);
});

test("explicit choice wins over the OS and is persisted", () => {
  mockMatchMedia(true);
  const { result } = renderHook(() => useTheme());
  act(() => result.current.setTheme("light"));
  expect(isDark()).toBe(false);
  expect(localStorage.getItem("ea-theme")).toBe("light");
  act(() => result.current.setTheme("dark"));
  expect(isDark()).toBe(true);
  expect(result.current.theme).toBe("dark");
});

test("still applies the choice when storage is unavailable", () => {
  mockMatchMedia(false);
  const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("denied");
  });
  const { result } = renderHook(() => useTheme());
  act(() => result.current.setTheme("dark"));
  expect(isDark()).toBe(true);
  spy.mockRestore();
});

test("falls back to system for a stored garbage value or unreadable storage", async () => {
  vi.resetModules();
  localStorage.setItem("ea-theme", "neon");
  expect((await import("./use-theme-store")).useThemeStore.getState().theme).toBe("system");
  vi.resetModules();
  const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("denied");
  });
  expect((await import("./use-theme-store")).useThemeStore.getState().theme).toBe("system");
  spy.mockRestore();
});
