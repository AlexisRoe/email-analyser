import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { phishingCase } from "@/demo";
import { createDemoBackend } from "@/demo/backend";
import { mockCommands } from "@/ipc/bindings";
import { renderAt } from "@/test-utils";
import { BodyPage } from "./BodyPage";

let fetchSpy: ReturnType<typeof vi.fn>;

async function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = await renderAt(
    `/case/${phishingCase.id}/body`,
    <QueryClientProvider client={client}>
      <BodyPage />
    </QueryClientProvider>,
  );
  await screen.findByRole("heading", { name: "What stands out" });
  return router;
}

beforeEach(() => {
  mockCommands(createDemoBackend({ storage: localStorage, analysisMs: 1 }));
  fetchSpy = vi.fn();
  vi.stubGlobal("fetch", fetchSpy);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("renders the body in the sandbox without any network request", async () => {
  const open = vi.spyOn(XMLHttpRequest.prototype, "open");
  await setup();
  const frame = screen.getByTitle(/Email body/);
  expect(frame.getAttribute("sandbox")).toBe("");
  const doc = frame.getAttribute("srcdoc") ?? "";
  expect(doc).toContain("img-src data:");
  expect(doc).not.toMatch(/\s(?:src|href)=/i);
  expect(doc).toContain('content:"7"');
  expect(fetchSpy).not.toHaveBeenCalled();
  expect(open).not.toHaveBeenCalled();
});

test("lists findings in reading order with labelled badges", async () => {
  await setup();
  expect(screen.getByText("9 things, in the order a reader meets them")).toBeInTheDocument();
  const header = screen.getByLabelText("Email header");
  expect(
    within(header).getByRole("button", { name: /^Finding 5: Replies go to a different domain/ }),
  ).toBeInTheDocument();
  const chips = screen.getByRole("region", { name: "Detected in headers" });
  expect(within(chips).getAllByRole("button")).toHaveLength(3);
});

test("clicking a badge opens the detail card; back returns to the list", async () => {
  await setup();
  fireEvent.click(screen.getByRole("button", { name: /^Finding 5:/ }));
  expect(screen.getByRole("heading", { name: /Replies go to a different domain/ })).toBeVisible();
  expect(within(screen.getByLabelText("Evidence")).getByText("Reply-To")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Open in Headers" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Copy defanged" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "All findings" }));
  expect(screen.getByRole("heading", { name: "What stands out" })).toBeVisible();
});

test("clicking a finding shows defanged evidence, copies it and opens IOCs", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  const router = await setup();
  fireEvent.click(screen.getByRole("button", { name: /A link shows one address/ }));
  expect(screen.getByText("hxxps://contoso-hr-portal[.]test/login?session=8f3a")).toBeVisible();
  expect(screen.getByTitle(/Email body/).getAttribute("srcdoc")).toContain("outline:2px solid");
  fireEvent.click(screen.getByRole("button", { name: "Copy defanged" }));
  expect(writeText).toHaveBeenCalledWith("hxxps://contoso-hr-portal[.]test/login?session=8f3a");
  fireEvent.click(screen.getByRole("button", { name: "Open in IOCs" }));
  expect(router.state.location.pathname).toBe(`/case/${phishingCase.id}/iocs`);
});

test("plain text and source views render as text", async () => {
  await setup();
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Plain text" }));
  const plain = screen.getByRole("region", { name: "Plain text" });
  expect(plain.textContent).toMatch(/^Dear colleague,/);
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Source" }));
  const source = await screen.findByRole("region", { name: "Source" });
  expect(source.textContent).toContain("Subject: Action required: your November payslip is ready");
  expect(source.querySelector("a")).toBeNull();
  await act(async () => undefined);
  expect(fetchSpy).not.toHaveBeenCalled();
});
