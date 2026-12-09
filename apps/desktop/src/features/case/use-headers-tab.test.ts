import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { phishingCase } from "@/demo";
import { createDemoBackend } from "@/demo/backend";
import { mockCommands } from "@/ipc/bindings";
import { queryWrapper } from "@/test-utils";
import { useHeadersTab } from "./use-headers-tab";

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));

beforeEach(() => {
  mockCommands(createDemoBackend({ storage: localStorage, analysisMs: 1 }));
});

async function ready() {
  const { result } = renderHook(() => useHeadersTab(phishingCase.id), { wrapper: queryWrapper() });
  await waitFor(() => expect(result.current.ready).toBe(true));
  return result;
}

const state = (r: Awaited<ReturnType<typeof ready>>) => {
  if (!r.current.ready) throw new Error("not ready");
  return r.current;
};

test("ignores unknown views and sort keys", async () => {
  const r = await ready();
  act(() => state(r).setView("nope"));
  act(() => state(r).table.setSort("nope"));
  expect(state(r).view).toBe("detected");
  expect(state(r).table.sort).toBe("order");
  act(() => state(r).table.setSort("name"));
  expect(state(r).table.sort).toBe("name");
  expect(state(r).authCheckedAt).toMatch(/2026/);
});

test("group chips toggle; a repeated custom filter is added once", async () => {
  const r = await ready();
  act(() => state(r).table.toggle("Routing"));
  expect(state(r).table.selected).toEqual(["Routing"]);
  act(() => state(r).table.toggle("Routing"));
  expect(state(r).table.selected).toEqual([]);
  act(() => {
    expect(state(r).table.addCustom("X-MS-*")).toBe(true);
  });
  act(() => {
    expect(state(r).table.addCustom("x-ms-*")).toBe(true);
  });
  expect(state(r).table.customs).toHaveLength(1);
  expect(state(r).table.selected).toEqual(["custom:x-ms-*"]);
  act(() => {
    expect(state(r).table.addCustom("")).toBe(false);
  });
});

test("fails when the headers cannot be loaded", async () => {
  mockCommands({
    ...createDemoBackend({ storage: localStorage, analysisMs: 1 }),
    getHeaders: () => {
      throw new Error("down");
    },
  });
  const { result } = renderHook(() => useHeadersTab(phishingCase.id), { wrapper: queryWrapper() });
  await waitFor(() => expect(result.current.failed).toBe(true));
  expect(result.current.ready).toBe(false);
});
