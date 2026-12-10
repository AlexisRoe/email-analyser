import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import { createDemoBackend } from "@/demo/backend";
import { commands, mockCommands } from "@/ipc/bindings";
import { queryWrapper } from "@/test-utils";
import { useAbout } from "./use-about";
import { useMailProviders, useSiem, useVirusTotal } from "./use-integrations";
import { useErase, useHeaderGroups, usePrivacy } from "./use-privacy";

beforeEach(() => {
  localStorage.clear();
  mockCommands(createDemoBackend({ storage: localStorage, analysisMs: 1 }));
});

function settingsHooks() {
  return renderHook(
    () => ({
      vt: useVirusTotal(),
      mail: useMailProviders(),
      siem: useSiem(),
      privacy: usePrivacy(),
      groups: useHeaderGroups(),
      erase: useErase(),
      about: useAbout(),
    }),
    { wrapper: queryWrapper() },
  );
}

test("VirusTotal: key hint after storing, auto lookups persist, key removable", async () => {
  const { result } = settingsHooks();
  await waitFor(() => expect(result.current.vt.ready).toBe(true));
  expect(result.current.vt.keyHint).toBeNull();
  await act(() => result.current.vt.saveKey("abcd1234"));
  await waitFor(() => expect(result.current.vt.keyHint).toBe("1234"));
  act(() => result.current.vt.setAuto("reputation_auto_hash", false));
  await waitFor(() => expect(result.current.vt.autoHash).toBe(false));
  await act(() => result.current.vt.removeKey());
  await waitFor(() => expect(result.current.vt.keyHint).toBeNull());
});

test("bad key: action reports failure, nothing stored", async () => {
  const { result } = settingsHooks();
  await waitFor(() => expect(result.current.vt.ready).toBe(true));
  expect(await act(() => result.current.vt.saveKey("bad key"))).toBe(false);
  expect(result.current.vt.keyHint).toBeNull();
});

test("mail providers and SIEM save through the backend", async () => {
  const { result } = settingsHooks();
  await waitFor(() => expect(result.current.siem.siem).not.toBeNull());
  await act(() => result.current.mail.save("microsoft", "123e4567-e89b-12d3-a456-426614174000"));
  await waitFor(() =>
    expect(result.current.mail.clientIds.microsoft).toBe("123e4567-e89b-12d3-a456-426614174000"),
  );
  const siem = result.current.siem.siem;
  if (!siem) throw new Error("no siem");
  await act(() => result.current.siem.save({ ...siem, enabled: true }));
  await waitFor(() => expect(result.current.siem.siem?.enabled).toBe(true));
  expect(await act(() => result.current.siem.test())).toBe(true);
  await act(() => result.current.siem.saveToken("tok-9876"));
  await waitFor(() => expect(result.current.siem.tokenHint).toBe("9876"));
  act(() => result.current.siem.preview());
  await waitFor(() => expect(result.current.siem.previewText).toContain("email_analyser.verdict"));
});

test("privacy: retention and auto-lock saved; export; header groups", async () => {
  const { result } = settingsHooks();
  await waitFor(() => expect(result.current.privacy.values).not.toBeNull());
  const values = result.current.privacy.values;
  if (!values) throw new Error("no values");
  await act(() => result.current.privacy.save({ ...values, logs_days: 30, auto_lock_minutes: 0 }));
  await waitFor(() =>
    expect(result.current.privacy.values).toMatchObject({ logs_days: 30, auto_lock_minutes: 0 }),
  );
  expect(await act(() => result.current.privacy.exportData())).toBe(true);
  await act(() => result.current.groups.save([{ name: "Only", headers: ["X-A"] }]));
  await waitFor(() =>
    expect(result.current.groups.groups).toEqual([{ name: "Only", headers: ["X-A"] }]),
  );
  expect(result.current.about).toMatchObject({ app_version: "demo" });
});

test("erase: request, cancel, confirm", async () => {
  const { result } = settingsHooks();
  await waitFor(() => expect(result.current.erase.messages).toHaveLength(3));
  act(() => result.current.erase.request({ scope: "all" }));
  expect(result.current.erase.pending).toEqual({ scope: "all" });
  act(() => result.current.erase.cancel());
  expect(result.current.erase.pending).toBeNull();
  const first = result.current.erase.messages[0];
  if (!first) throw new Error("no message");
  act(() =>
    result.current.erase.request({ scope: "messages", id: first.id, subject: first.subject }),
  );
  await act(() => result.current.erase.confirm());
  await waitFor(() => expect(result.current.erase.messages).toHaveLength(2));
  act(() => result.current.erase.request({ scope: "sender", address: "nobody@example.org" }));
  await act(() => result.current.erase.confirm());
  act(() => result.current.erase.request({ scope: "all" }));
  await act(() => result.current.erase.confirm());
  await waitFor(() => expect(result.current.erase.messages).toHaveLength(0));
});

test("erase account: account and tokens go", async () => {
  await commands.setOauthClientId("gmail", "abc");
  const connected = await commands.connectAccount("gmail");
  if (connected.status !== "ok") throw new Error("connect failed");
  const { result } = settingsHooks();
  await waitFor(() => expect(result.current.erase.accounts).toHaveLength(1));
  act(() =>
    result.current.erase.request({
      scope: "account",
      id: connected.data.id,
      address: connected.data.address,
    }),
  );
  await act(() => result.current.erase.confirm());
  await waitFor(() => expect(result.current.erase.accounts).toEqual([]));
});
