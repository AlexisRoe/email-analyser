import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { phishingCase } from "@/demo";
import { createDemoBackend } from "@/demo/backend";
import { mockCommands } from "@/ipc/bindings";
import { renderAt } from "@/test-utils";
import { useCaseMenu } from "./use-case-menu";

type Menu = ReturnType<typeof useCaseMenu>;
let menu: Menu | undefined;

function Probe() {
  menu = useCaseMenu(phishingCase.id);
  return <p>{menu.data ? `${menu.data.score}:${menu.data.userVerdict ?? "none"}` : "loading"}</p>;
}

async function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = await renderAt(
    `/case/${phishingCase.id}/body`,
    <QueryClientProvider client={client}>
      <Probe />
    </QueryClientProvider>,
  );
  await screen.findByText(/^82:/);
  return router;
}

beforeEach(() => {
  menu = undefined;
  mockCommands(createDemoBackend({ storage: localStorage, analysisMs: 1 }));
});
afterEach(() => vi.restoreAllMocks());

test("builds summary data from report, headers and list", async () => {
  await setup();
  expect(menu?.data).toMatchObject({ score: 82, verdict: "phishing", sha256: phishingCase.id });
  expect(menu?.data?.subject).not.toBe("");
  expect(menu?.data?.attachments).toBeGreaterThan(0);
});

test("user verdict is stored and shown", async () => {
  await setup();
  act(() => menu?.setUserVerdict("spam"));
  expect(await screen.findByText("82:spam")).toBeInTheDocument();
});

test("copies only defanged indicators", async () => {
  await setup();
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  await act(() => menu?.copyIocs());
  const text = writeText.mock.calls[0]?.[0] as string;
  expect(text).toContain("hxxp");
  expect(text).not.toMatch(/https?:\/\//);
});

test("download rebuilds the raw message from hex windows", async () => {
  await setup();
  let blob: Blob | undefined;
  URL.createObjectURL = vi.fn((b: Blob) => {
    blob = b;
    return "blob:x";
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
  await act(() => menu?.downloadOriginal());
  expect(await blob?.text()).toBe(phishingCase.rawEml);
});

test("delete removes the case and goes to All cases", async () => {
  const router = await setup();
  await act(() => menu?.deleteCase());
  await waitFor(() => expect(router.state.location.pathname).toBe("/"));
});
