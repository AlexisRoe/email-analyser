import { renderHook, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";
import { mockCommands } from "@/ipc/bindings";
import { queryWrapper } from "@/test-utils";
import { useVersionLabel } from "./use-version-label";

test("formats app and rules version once loaded", async () => {
  mockCommands({
    appInfo: () => ({ app_version: "1.2.3", engine_version: "1.2.3", rules_version: 4 }),
  });
  const { result } = renderHook(() => useVersionLabel(), { wrapper: queryWrapper() });
  expect(result.current).toBeNull();
  await waitFor(() => expect(result.current).toBe("v1.2.3 · rules v4"));
});
