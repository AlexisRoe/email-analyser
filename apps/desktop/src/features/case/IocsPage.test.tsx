import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { legitCase, phishingCase } from "@/demo";
import { createDemoBackend } from "@/demo/backend";
import { mockCommands } from "@/ipc/bindings";
import { renderAt } from "@/test-utils";
import { IocsPage } from "./IocsPage";
import { useVtNoticeStore } from "./use-vt-notice-store";

let writeText: ReturnType<typeof vi.fn>;

async function setup(id = phishingCase.id) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await renderAt(
    `/case/${id}/iocs`,
    <QueryClientProvider client={client}>
      <TooltipProvider>
        <IocsPage />
      </TooltipProvider>
    </QueryClientProvider>,
  );
  await screen.findByRole("heading", { name: "Findings in Links" });
}

const tab = (name: RegExp) => screen.getByRole("tab", { name });
const open = (name: RegExp) => {
  fireEvent.mouseDown(tab(name));
  fireEvent.click(tab(name));
};

beforeEach(() => {
  mockCommands(createDemoBackend({ storage: localStorage, analysisMs: 1 }));
  useVtNoticeStore.setState({ acknowledged: false });
  writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("sub-tab counts add up to the IOC count", async () => {
  await setup();
  expect(tab(/Links\s*5/)).toBeVisible();
  expect(tab(/Domains\s*5/)).toBeVisible();
  expect(tab(/IP addresses\s*3/)).toBeVisible();
  expect(tab(/Images\s*3/)).toBeVisible();
});

test("links table: defanged targets, never links", async () => {
  await setup();
  const table = screen.getByRole("table", { name: "Links" });
  expect(
    within(table).getByText("hxxps://contoso-hr-portal[.]test/login?session=8f3a"),
  ).toBeVisible();
  expect(within(table).getAllByText(/Text ≠ target/).length).toBe(1);
  expect(document.querySelector("a[href]")).toBeNull();
  expect(table.textContent).not.toMatch(/https?:\/\//);
  const look = screen.getByRole("region", { name: "What to look for" });
  expect(look).toHaveTextContent(/1 mismatch/);
});

test("flagged only hides clean rows", async () => {
  await setup();
  const table = () => screen.getByRole("table", { name: "Links" });
  expect(within(table()).getAllByRole("row")).toHaveLength(6);
  fireEvent.click(screen.getByRole("button", { name: "Flagged only" }));
  expect(screen.getByRole("button", { name: "Flagged only" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  // The mailto row is not flagged.
  expect(within(table()).getAllByRole("row")).toHaveLength(5);
});

test("copy all IOCs writes defanged text only", async () => {
  await setup();
  fireEvent.click(screen.getByRole("button", { name: "Copy all IOCs" }));
  await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
  const text = writeText.mock.calls[0]?.[0] as string;
  expect(text).toContain("hxxps://contoso-hr-portal[.]test/login?session=8f3a");
  expect(text).toContain("203[.]0[.]113[.]45");
  expect(text).not.toMatch(/https?:\/\//);
});

test("Check URL: VirusTotal notice first, then the result in the row", async () => {
  await setup();
  const button = screen.getByRole("button", {
    name: "Check URL hxxps://short[.]example/x7Qp on VirusTotal",
  });
  fireEvent.click(button);
  const dialog = await screen.findByRole("dialog", { name: "Look up on VirusTotal?" });
  expect(dialog).toHaveTextContent(/added to VirusTotal's dataset/);
  fireEvent.click(within(dialog).getByRole("button", { name: "Look up" }));
  expect(await screen.findByText("14 malicious, 3 suspicious")).toBeVisible();
  // Second lookup in the session: no notice.
  fireEvent.click(
    screen.getByRole("button", {
      name: "Check URL hxxps://contoso-hr-portal[.]test/help on VirusTotal",
    }),
  );
  await waitFor(() => expect(screen.getAllByText("14 malicious, 3 suspicious")).toHaveLength(2));
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("cancel on the notice looks nothing up", async () => {
  await setup();
  fireEvent.click(
    screen.getByRole("button", { name: "Check URL hxxps://short[.]example/x7Qp on VirusTotal" }),
  );
  const dialog = await screen.findByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.queryByText(/malicious/)).toBeNull();
});

test("domains: WHOIS · DNS disabled until the backend lands", async () => {
  await setup();
  open(/Domains/);
  const table = await screen.findByRole("table", { name: "Domains" });
  const whois = within(table).getByRole("button", { name: "WHOIS and DNS for c0ntoso-hr[.]test" });
  expect(whois).toBeDisabled();
  expect(within(table).getByText("Claimed sender · auth fails")).toBeVisible();
  expect(screen.getByRole("heading", { name: "Findings in Domains" })).toBeVisible();
});

test("IP addresses and images", async () => {
  await setup();
  open(/IP addresses/);
  const ips = await screen.findByRole("table", { name: "IP addresses" });
  expect(within(ips).getByText("mail.c0ntoso-hr.test")).toBeVisible();
  expect(within(ips).getByText("Not in SPF")).toBeVisible();
  open(/Images/);
  const images = await screen.findByRole("list", { name: "Images" });
  expect(within(images).getAllByRole("listitem")).toHaveLength(3);
  expect(within(images).getByText("Not loaded. Remote images stay blocked.")).toBeVisible();
  expect(document.querySelector("img")).toBeNull();
});

test("a finding opens its detail and outlines its row", async () => {
  await setup();
  fireEvent.click(screen.getByRole("button", { name: /A link shows one address/ }));
  expect(await screen.findByRole("heading", { name: /A link shows one address/ })).toBeVisible();
  const outlined = document.querySelector("tr.outline-2");
  expect(outlined).toHaveTextContent("hxxps://contoso-hr-portal[.]test/login");
});

test("clean case: nothing flagged", async () => {
  await setup(legitCase.id);
  fireEvent.click(screen.getByRole("button", { name: "Flagged only" }));
  expect(screen.getByText("Nothing flagged in this view.")).toBeVisible();
});
