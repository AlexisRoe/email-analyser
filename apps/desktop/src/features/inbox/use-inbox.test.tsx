import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { events, type MessageSummary_Serialize, mockCommands } from "@/ipc/bindings";
import { queryWrapper } from "@/test-utils";
import { useInbox } from "./use-inbox";
import { useInboxStore } from "./use-inbox-store";

const navigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));

const ID = "a".repeat(64);
function summary(over: Partial<MessageSummary_Serialize> = {}): MessageSummary_Serialize {
  return {
    id: ID,
    status: "done",
    verdict: "phishing",
    score: 90,
    subject: "Payslip",
    from: null,
    date: new Date().toISOString(),
    size: 1,
    user_verdict: null,
    labels: [],
    has_note: false,
    ...over,
  };
}

beforeEach(() => {
  navigate.mockReset();
  useInboxStore.getState().reset();
});

test("starts idle and loads the list", async () => {
  mockCommands({ listMessages: () => [summary()] });
  const { result } = renderHook(() => useInbox(), { wrapper: queryWrapper() });
  expect(result.current.isImporting).toBe(false);
  expect(result.current.importError).toBeNull();
  await waitFor(() => expect(result.current.rows).toHaveLength(1));
  expect(result.current.rows[0]?.title).toBe("Payslip");
});

test("exposes a typed core error as a message", async () => {
  mockCommands({
    listMessages: () => [],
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

test("opens the case after importing exactly one file", async () => {
  mockCommands({ listMessages: () => [], importMessages: () => [ID] });
  const { result } = renderHook(() => useInbox(), { wrapper: queryWrapper() });
  act(() => result.current.importFiles());
  await waitFor(() =>
    expect(navigate).toHaveBeenCalledWith({ to: "/case/$id/body", params: { id: ID } }),
  );
});

test("stays on the list after importing several files", async () => {
  mockCommands({ listMessages: () => [], importMessages: () => [ID, "b".repeat(64)] });
  const { result } = renderHook(() => useInbox(), { wrapper: queryWrapper() });
  act(() => result.current.importFiles());
  await waitFor(() => expect(result.current.isImporting).toBe(false));
  expect(navigate).not.toHaveBeenCalled();
});

test("filters rows through the store", async () => {
  mockCommands({
    listMessages: () => [
      summary(),
      summary({ id: "b".repeat(64), verdict: "clean", subject: "Lunch" }),
    ],
  });
  const { result } = renderHook(() => useInbox(), { wrapper: queryWrapper() });
  await waitFor(() => expect(result.current.rows).toHaveLength(2));
  act(() => result.current.setFilter("verdict", "verified"));
  expect(result.current.rows.map((r) => r.title)).toEqual(["Lunch"]);
  expect(result.current.filtersActive).toBe(true);
  act(() => result.current.resetFilters());
  expect(result.current.rows).toHaveLength(2);
});

test("refreshes the list on analysis-done", async () => {
  let status: MessageSummary_Serialize["status"] = "analysing";
  mockCommands({ listMessages: () => [summary({ status })] });
  const { result } = renderHook(() => useInbox(), { wrapper: queryWrapper() });
  await waitFor(() => expect(result.current.rows[0]?.status).toBe("analysing"));
  status = "done";
  await act(async () => {
    await events.analysisDone.emit({ id: ID });
  });
  await waitFor(() => expect(result.current.rows[0]?.status).toBe("done"));
});
