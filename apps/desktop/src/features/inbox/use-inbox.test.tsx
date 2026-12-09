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
