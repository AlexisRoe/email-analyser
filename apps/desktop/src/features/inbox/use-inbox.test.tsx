import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";
import { mockCommands } from "@/ipc/bindings";
import { queryWrapper } from "@/test-utils";
import { useInbox } from "./use-inbox";

test("starts idle without error", () => {
  mockCommands({ importMessages: () => [] });
  const { result } = renderHook(() => useInbox(), { wrapper: queryWrapper() });
  expect(result.current.isImporting).toBe(false);
  expect(result.current.importError).toBeNull();
});

test("exposes a typed core error as a message", async () => {
  mockCommands({
    importMessages: () => {
      throw { kind: "not_implemented", detail: "import" };
    },
  });
  const { result } = renderHook(() => useInbox(), { wrapper: queryWrapper() });
  act(() => result.current.importFiles());
  await waitFor(() => expect(result.current.importError).toBe("Not implemented: import"));
  expect(result.current.isImporting).toBe(false);
});

test("offers demo data when there are no cases", async () => {
  mockCommands({ listMessages: () => [] });
  const { result } = renderHook(() => useInbox(), { wrapper: queryWrapper() });
  await waitFor(() => expect(result.current.showDemoOffer).toBe(true));
});

test("offers demo data when the list is not available yet", async () => {
  mockCommands({
    listMessages: () => {
      throw { kind: "not_implemented", detail: "list_messages" };
    },
  });
  const { result } = renderHook(() => useInbox(), { wrapper: queryWrapper() });
  await waitFor(() => expect(result.current.showDemoOffer).toBe(true));
});

test("no offer while loading or when cases exist", async () => {
  mockCommands({ listMessages: () => [{ id: "a".repeat(64) } as never] });
  const { result } = renderHook(() => useInbox(), { wrapper: queryWrapper() });
  expect(result.current.showDemoOffer).toBe(false);
  await waitFor(() => expect(result.current.showDemoOffer).toBe(false));
});

test("no offer when demo is already on", async () => {
  localStorage.setItem("ea.demo", "1");
  mockCommands({ listMessages: () => [] });
  const { result } = renderHook(() => useInbox(), { wrapper: queryWrapper() });
  await waitFor(() => expect(result.current.showDemoOffer).toBe(false));
  localStorage.clear();
});
