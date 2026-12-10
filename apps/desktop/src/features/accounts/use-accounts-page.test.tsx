import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import { createDemoBackend } from "@/demo/backend";
import { commands, mockCommands } from "@/ipc/bindings";
import { queryWrapper } from "@/test-utils";
import { useAccountsPage } from "./use-accounts-page";

beforeEach(() => {
  localStorage.clear();
  mockCommands(createDemoBackend({ storage: localStorage }));
});

test("connect needs a client ID; connect and disconnect a fake account", async () => {
  const { result } = renderHook(() => useAccountsPage(), { wrapper: queryWrapper() });
  await waitFor(() => expect(result.current.cards).toHaveLength(2));
  expect(result.current.cards[0]).toMatchObject({
    provider: "gmail",
    hasClientId: false,
    account: null,
  });
  expect(await act(() => result.current.connect("gmail"))).toBe(false);

  await commands.setOauthClientId("gmail", "abc");
  const { result: page } = renderHook(() => useAccountsPage(), { wrapper: queryWrapper() });
  await waitFor(() => expect(page.current.cards[0]?.hasClientId).toBe(true));
  expect(await act(() => page.current.connect("gmail"))).toBe(true);
  await waitFor(() =>
    expect(page.current.cards[0]?.account).toMatchObject({ address: "analyst@example.com" }),
  );
  const id = page.current.cards[0]?.account?.id ?? "";
  expect(page.current.cards[0]?.account?.since).not.toBe("");
  expect(await act(() => page.current.disconnect(id))).toBe(true);
  await waitFor(() => expect(page.current.cards[0]?.account).toBeNull());
});
