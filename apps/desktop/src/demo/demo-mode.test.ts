import { afterEach, expect, test, vi } from "vitest";
import { isDemoEnabled, isDemoForced, reloadApp, setDemoEnabled } from "./demo-mode";

afterEach(() => {
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

test("off by default, on after switching on, off again", () => {
  expect(isDemoEnabled()).toBe(false);
  setDemoEnabled(true);
  expect(isDemoEnabled()).toBe(true);
  setDemoEnabled(false);
  expect(isDemoEnabled()).toBe(false);
});

test("only the exact stored flag counts", () => {
  localStorage.setItem("ea.demo", "yes");
  expect(isDemoEnabled()).toBe(false);
});

test("the browser preview forces demo on", () => {
  vi.stubEnv("EA_MOCK_IPC", "true");
  expect(isDemoForced()).toBe(true);
  expect(isDemoEnabled()).toBe(true);
});

test("unavailable storage means demo off and no crash", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("denied");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("denied");
  });
  expect(isDemoEnabled()).toBe(false);
  expect(() => setDemoEnabled(true)).not.toThrow();
});

test("reloadApp reloads the page", () => {
  const reload = vi.fn();
  vi.spyOn(window, "location", "get").mockReturnValue({ reload } as unknown as Location);
  reloadApp();
  expect(reload).toHaveBeenCalledOnce();
});
