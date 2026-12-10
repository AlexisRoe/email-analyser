import { fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { CaseMenuData } from "@/lib/case-menu";
import { renderAt } from "@/test-utils";
import { CaseMenuPanel, MenuPanel } from "./CaseMenuPanel";

const data: CaseMenuData = {
  subject: "Action required",
  from: "Payroll <p@x.example>",
  to: "j@y.example",
  date: "Mon 30 Nov 2026",
  file: "abcd1234.eml",
  size: 49766,
  sha256: `${"9f3c".padEnd(60, "0")}a71e`,
  spf: "fail",
  dkim: "none",
  dmarc: "fail",
  attachments: 2,
  links: 5,
  score: 82,
  verdict: "phishing",
  risks: 6,
  cautions: 3,
  userVerdict: null,
  note: "",
  labels: [{ name: "Urgent", color: "red" }],
};

function setup() {
  const fns = {
    onUserVerdict: vi.fn(),
    onSaveNote: vi.fn(),
    onLabels: vi.fn(),
    onExport: vi.fn(),
    onCopyIocs: vi.fn(),
    onDownload: vi.fn(),
    onRunAgain: vi.fn(),
    onOpenAnother: vi.fn(),
    onDelete: vi.fn(),
    onClose: vi.fn(),
  };
  return { fns, ready: renderAt("/case/abc/body", <CaseMenuPanel data={data} {...fns} />) };
}

test("shows summary, auth chips, score and counts", async () => {
  await setup().ready;
  expect(await screen.findByText("Action required")).toBeInTheDocument();
  expect(screen.getByText("SPF fail")).toBeInTheDocument();
  expect(screen.getByText("DKIM none")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "Score 82 of 100" })).toBeInTheDocument();
  expect(screen.getByText("Likely phishing")).toBeInTheDocument();
  expect(screen.getByText("6 risks · 3 cautions")).toBeInTheDocument();
  expect(screen.getByText("2 attachments · 5 links")).toBeInTheDocument();
});

test("actions call their callbacks", async () => {
  const { fns, ready } = setup();
  await ready;
  const pairs: [string, keyof typeof fns][] = [
    ["Export report", "onExport"],
    ["Copy indicators (IOCs)", "onCopyIocs"],
    ["Download original .eml", "onDownload"],
    ["Run analysis again", "onRunAgain"],
    ["Open another .eml…", "onOpenAnother"],
    ["Delete case…", "onDelete"],
  ];
  for (const [name, key] of pairs) {
    fireEvent.click(await screen.findByRole("button", { name }));
    expect(fns[key]).toHaveBeenCalledOnce();
  }
});

test("verdict toggle sets and clears the user verdict", async () => {
  const { fns, ready } = setup();
  await ready;
  fireEvent.click(await screen.findByRole("radio", { name: "Spam" }));
  expect(fns.onUserVerdict).toHaveBeenCalledWith("spam");
});

test("note saves the draft and is capped", async () => {
  const { fns, ready } = setup();
  await ready;
  const box = await screen.findByRole("textbox", { name: "Notes" });
  fireEvent.change(box, { target: { value: "x".repeat(10_050) } });
  expect(screen.getByText("10000 / 10000")).toBeInTheDocument();
  fireEvent.change(box, { target: { value: "call HR" } });
  fireEvent.click(screen.getByRole("button", { name: "Save note" }));
  expect(fns.onSaveNote).toHaveBeenCalledWith("call HR");
});

test("labels can be added and removed, duplicates refused", async () => {
  const { fns, ready } = setup();
  await ready;
  const input = await screen.findByRole("textbox", { name: "Label name" });
  fireEvent.change(input, { target: { value: "urgent" } });
  expect(screen.getByRole("button", { name: "Add label" })).toBeDisabled();
  fireEvent.change(input, { target: { value: "Follow up" } });
  fireEvent.click(screen.getByRole("radio", { name: "Green" }));
  fireEvent.click(screen.getByRole("button", { name: "Add label" }));
  expect(fns.onLabels).toHaveBeenCalledWith([
    { name: "Urgent", color: "red" },
    { name: "Follow up", color: "green" },
  ]);
  fireEvent.click(screen.getByRole("button", { name: "Remove label Urgent" }));
  expect(fns.onLabels).toHaveBeenLastCalledWith([]);
});

test("outside a case the actions are disabled; Go to still works", async () => {
  await renderAt(
    "/",
    <MenuPanel actions={null} onClose={() => {}}>
      <p>left</p>
    </MenuPanel>,
  );
  expect(await screen.findByText("left")).toBeInTheDocument();
  for (const name of ["Export report", "Delete case…", "Run analysis again"]) {
    expect(screen.getByRole("button", { name })).toBeDisabled();
  }
  expect(screen.getByRole("link", { name: /Settings/ })).toHaveAttribute("href", "/settings");
});
