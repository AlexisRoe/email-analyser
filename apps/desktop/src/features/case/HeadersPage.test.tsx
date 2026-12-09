import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { legitCase, phishingCase } from "@/demo";
import { createDemoBackend } from "@/demo/backend";
import { mockCommands } from "@/ipc/bindings";
import { renderAt } from "@/test-utils";
import { HeadersPage } from "./HeadersPage";

let fetchSpy: ReturnType<typeof vi.fn>;

async function setup(id = phishingCase.id) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = await renderAt(
    `/case/${id}/headers`,
    <QueryClientProvider client={client}>
      <HeadersPage />
    </QueryClientProvider>,
  );
  await screen.findByRole("heading", { name: "Findings in Headers" });
  return router;
}

const openTab = (name: RegExp) => fireEvent.mouseDown(screen.getByRole("tab", { name }));
const shownRows = () => screen.getAllByRole("row").length - 1;

beforeEach(() => {
  mockCommands(createDemoBackend({ storage: localStorage, analysisMs: 1 }));
  fetchSpy = vi.fn();
  vi.stubGlobal("fetch", fetchSpy);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("Detected: scanner, forwarded and newsletter cards; untracked groups listed", async () => {
  await setup();
  expect(screen.getByRole("tab", { name: /Detected\s*4/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  expect(
    screen.getByRole("heading", { name: "Microsoft Defender flagged this as phishing" }),
  ).toBeVisible();
  expect(screen.getByText("CAT PHSH")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: /Forwarded \(resent\)/ })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Presents itself as a newsletter" })).toBeVisible();
  expect(screen.getByText(/Also tracked, not found:/)).toHaveTextContent(
    "In-Reply-To / References (reply) · Proofpoint · Mimecast · Google Workspace · Barracuda",
  );
  const card = screen.getByRole("article", { name: /Microsoft Defender flagged/ });
  fireEvent.click(within(card).getByRole("button", { name: "Show 4 headers" }));
  expect(within(card).getByText("X-Forefront-Antispam-Report")).toBeVisible();
  expect(within(card).getByRole("button", { name: "Hide 4 headers" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  expect(fetchSpy).not.toHaveBeenCalled();
});

test("right panel: header findings numbered as on Body, and what to look for", async () => {
  await setup();
  const findings = screen.getByRole("region", { name: "Findings in Headers" });
  expect(within(findings).getByText("5 linked to this view")).toBeInTheDocument();
  expect(within(findings).getAllByRole("button")[0]).toHaveTextContent(/^1DMARC failed/);
  const look = screen.getByRole("region", { name: "What to look for" });
  expect(look).toHaveTextContent(/share one domain\.\s*: 2 domains/);
  expect(look).toHaveTextContent(/DMARC pass\.\s*: SPF and DMARC fail/);
  expect(look).toHaveTextContent(/reverse-DNS name\.\s*: None/);
  expect(look).toHaveTextContent(/first Received time\.\s*: 3 s apart/);
  expect(look).toHaveTextContent(/did not flag it\.\s*: Microsoft Defender: phishing/);
});

test("Route & authentication: hops in travel order and auth results", async () => {
  await setup();
  openTab(/Route & authentication/);
  const hops = screen.getByRole("region", { name: "Received hops" });
  const items = within(hops).getAllByRole("listitem");
  expect(items).toHaveLength(3);
  expect(items[0]).toHaveTextContent(/Hop 1\s*origin/);
  expect(items[0]).toHaveTextContent("relay2.mailbox-relay.test");
  expect(items[2]).toHaveTextContent("+7 s");
  const auth = screen.getByRole("region", { name: "Authentication" });
  expect(within(auth).getByText("SPF").parentElement).toHaveTextContent("fail");
  expect(within(auth).getByText("DKIM").parentElement).toHaveTextContent("pass");
  expect(within(auth).getByText("Received-SPF")).toBeInTheDocument();
});

test("All headers: search, group chips, flagged-only and custom filter combine", async () => {
  await setup();
  openTab(/All headers/);
  expect(screen.getByText("Showing 31 of 31 headers")).toBeInTheDocument();
  expect(shownRows()).toBe(31);

  const groups = screen.getByRole("list", { name: "Header groups" });
  fireEvent.click(within(groups).getByRole("button", { name: /^Routing/ }));
  expect(screen.getByText("Showing 4 of 31 headers")).toBeInTheDocument();
  fireEvent.click(within(groups).getByRole("button", { name: /^Identity/ }));
  expect(screen.getByText("Showing 9 of 31 headers")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Flagged only" }));
  expect(screen.getByText("Showing 3 of 31 headers")).toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox", { name: "Search name or value" }), {
    target: { value: "reply" },
  });
  expect(screen.getByText("Showing 1 of 31 headers")).toBeInTheDocument();
  const flagged = screen.getByRole("row", { name: /Reply-To/ });
  expect(within(flagged).getByText(/hr-support@mailbox-relay\.test/)).toHaveClass("bg-risk-soft");

  fireEvent.click(within(groups).getByRole("button", { name: /^All/ }));
  fireEvent.click(screen.getByRole("button", { name: "Flagged only" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search name or value" }), {
    target: { value: "" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Custom filter" }));
  const input = await screen.findByLabelText("Header names");
  fireEvent.change(input, { target: { value: "bad:name" } });
  fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
  expect(screen.getByText(/Use header names/)).toBeInTheDocument();
  fireEvent.change(input, { target: { value: "X-MS-*, x-microsoft-*" } });
  fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
  expect(screen.getByText("Showing 3 of 31 headers")).toBeInTheDocument();
  fireEvent.click(within(groups).getByRole("button", { name: /^Mail client/ }));
  expect(screen.getByText("Showing 4 of 31 headers")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove filter x-ms-*, x-microsoft-*" }));
  expect(screen.getByText("Showing 1 of 31 headers")).toBeInTheDocument();
});

test("a header finding opens its detail; Open in Headers outlines its rows", async () => {
  await setup();
  const findings = screen.getByRole("region", { name: "Findings in Headers" });
  fireEvent.click(
    within(findings).getByRole("button", { name: /Replies go to a different domain/ }),
  );
  expect(screen.getByRole("heading", { name: /Replies go to a different domain/ })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Open in Headers" }));
  expect(screen.getByRole("tab", { name: /All headers/ })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("row", { name: /Reply-To/ })).toHaveClass("bg-accent");
  fireEvent.click(screen.getByRole("button", { name: "All findings" }));
  expect(screen.getByRole("heading", { name: "Findings in Headers" })).toBeVisible();
});

test("a clean message: nothing flagged by scanners, auth passes", async () => {
  await setup(legitCase.id);
  const look = screen.getByRole("region", { name: "What to look for" });
  expect(look).toHaveTextContent(/DMARC pass\.\s*: all pass/);
  await act(async () => undefined);
  expect(fetchSpy).not.toHaveBeenCalled();
});
