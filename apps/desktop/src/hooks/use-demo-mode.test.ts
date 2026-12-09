import { renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useDemoMode } from "./use-demo-mode";

const reload = vi.fn();
vi.mock("@/demo/demo-mode", async (original) => ({
  ...(await original<typeof import("@/demo/demo-mode")>()),
  reloadApp: () => reload(),
}));

afterEach(() => {
  localStorage.clear();
  reload.mockClear();
});

test("reports the stored state", () => {
  expect(renderHook(() => useDemoMode()).result.current).toMatchObject({
    enabled: false,
    locked: false,
  });
  localStorage.setItem("ea.demo", "1");
  expect(renderHook(() => useDemoMode()).result.current.enabled).toBe(true);
});

test("switching stores the choice and reloads", () => {
  const { result } = renderHook(() => useDemoMode());
  result.current.setEnabled(true);
  expect(localStorage.getItem("ea.demo")).toBe("1");
  expect(reload).toHaveBeenCalledOnce();
  result.current.setEnabled(false);
  expect(localStorage.getItem("ea.demo")).toBeNull();
  expect(reload).toHaveBeenCalledTimes(2);
});
