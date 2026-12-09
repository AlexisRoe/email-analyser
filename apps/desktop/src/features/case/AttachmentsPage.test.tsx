import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { legitCase, phishingCase } from "@/demo";
import { createDemoBackend } from "@/demo/backend";
import { mockCommands } from "@/ipc/bindings";
import { renderAt } from "@/test-utils";
import { AttachmentsPage } from "./AttachmentsPage";

const ATT = phishingCase.report.report.document.attachments[0];
const NAME = "Payslip_Nov2026.pdf.html";
let writeText: ReturnType<typeof vi.fn>;

async function setup(id = phishingCase.id) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await renderAt(
    `/case/${id}/attachments`,
    <QueryClientProvider client={client}>
      <AttachmentsPage />
    </QueryClientProvider>,
  );
  await screen.findByRole("heading", { name: "Findings in Attachments" });
}

const card = () => screen.getByRole("article", { name: NAME });

beforeEach(() => {
  mockCommands(createDemoBackend({ storage: localStorage, analysisMs: 1 }));
  writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("card: claimed vs actual type, disguised flag, size, hash, reputation placeholder", async () => {
  await setup();
  const c = within(card());
  expect(c.getByText("Disguised file type")).toBeVisible();
  expect(c.getByText("application/pdf")).toBeVisible();
  expect(c.getByText("text/html")).toBeVisible();
  expect(c.getByText("attachment")).toBeVisible();
  expect(c.getByText(ATT?.sha256 as string)).toBeVisible();
  expect(c.getByText("Not checked")).toBeVisible();
  const look = screen.getByRole("region", { name: "What to look for" });
  expect(look).toHaveTextContent(/matches the name\.\s*:\s*PDF is HTML/);
  expect(look).toHaveTextContent(/No double extensions\.\s*:\s*\.pdf\.html/);
});

test("filter strip: All and one chip per attachment", async () => {
  await setup();
  const strip = screen.getByRole("list", { name: "Show attachments" });
  const all = within(strip).getByRole("button", { name: /All\s*1/ });
  expect(all).toHaveAttribute("aria-pressed", "true");
  const chip = within(strip).getByRole("button", { name: new RegExp(NAME) });
  fireEvent.click(chip);
  expect(chip).toHaveAttribute("aria-pressed", "true");
  expect(card()).toBeVisible();
});

test("finding opens its detail and outlines the attachment", async () => {
  await setup();
  fireEvent.click(screen.getByRole("button", { name: /looks like a PDF but is a web page/ }));
  expect(screen.getByRole("heading", { name: /looks like a PDF/ })).toBeVisible();
  expect(card().className).toContain("outline-2");
  fireEvent.click(screen.getByRole("button", { name: "Open in Attachments" }));
  expect(screen.getByRole("button", { name: new RegExp(NAME) })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  fireEvent.click(screen.getByRole("button", { name: "All findings" }));
  expect(screen.getByRole("heading", { name: "Findings in Attachments" })).toBeVisible();
});

test("Copy hash copies the SHA-256", async () => {
  await setup();
  fireEvent.click(within(card()).getByRole("button", { name: "Copy hash" }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(ATT?.sha256));
});

test("Save in password-protected .zip reports the password", async () => {
  const success = vi.spyOn(toast, "success");
  await setup();
  fireEvent.click(within(card()).getByRole("button", { name: "Save in password-protected .zip" }));
  await waitFor(() =>
    expect(success).toHaveBeenCalledWith("Saved as a password-protected .zip", {
      description: expect.stringContaining("Password: infected"),
    }),
  );
});

test("Save failure from the core shows a toast", async () => {
  const error = vi.spyOn(toast, "error");
  mockCommands({
    ...createDemoBackend({ storage: localStorage, analysisMs: 1 }),
    saveAttachmentZip: () => {
      throw { kind: "not_implemented", detail: "save_attachment_zip" };
    },
  });
  await setup();
  fireEvent.click(within(card()).getByRole("button", { name: "Save in password-protected .zip" }));
  await waitFor(() =>
    expect(error).toHaveBeenCalledWith("Saving attachments is not available yet"),
  );
});

test("hex dialog: preformatted rows, signature mark, pages", async () => {
  // jsdom has no layout: a 480 px viewport and 24 px rows.
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(480);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(24);
  await setup();
  fireEvent.click(within(card()).getByRole("button", { name: "Inspect contents" }));
  const dialog = await screen.findByRole("dialog", { name: `Contents of ${NAME}` });
  const d = within(dialog);
  await d.findByText("00000000");
  const size = ATT?.size as number;
  expect(d.getByText(`Bytes 1–4,096 of ${size.toLocaleString("en-GB")}`)).toBeVisible();
  expect(d.getByText("Page 1 of 2")).toBeVisible();
  expect(d.getAllByTitle("file signature")[0]).toHaveTextContent("3c 68 74 6d 6c");
  expect(d.getByRole("button", { name: /Previous page/ })).toBeDisabled();
  // Virtualised: only a window of the 256-row page is in the DOM.
  expect(d.getAllByRole("row").length).toBeLessThan(100);

  fireEvent.click(d.getByRole("button", { name: /Next page/ }));
  await d.findByText("00001000");
  expect(d.getByText("Page 2 of 2")).toBeVisible();
  expect(d.getByRole("button", { name: /Next page/ })).toBeDisabled();
  expect(d.queryByTitle("file signature")).toBeNull();

  fireEvent.keyDown(dialog, { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

test("hex dialog shows the core's error", async () => {
  mockCommands({
    ...createDemoBackend({ storage: localStorage, analysisMs: 1 }),
    getHex: () => {
      throw { kind: "not_implemented", detail: "get_hex" };
    },
  });
  await setup();
  fireEvent.click(within(card()).getByRole("button", { name: "Inspect contents" }));
  const dialog = await screen.findByRole("dialog");
  expect(await within(dialog).findByRole("alert")).toHaveTextContent(
    "The byte view is not available yet",
  );
});

test("an email without attachments says so", async () => {
  await setup(legitCase.id);
  expect(screen.getByText("This email has no attachments.")).toBeVisible();
  expect(screen.queryByRole("list", { name: "Show attachments" })).toBeNull();
  expect(screen.queryByRole("region", { name: "What to look for" })).toBeNull();
});
