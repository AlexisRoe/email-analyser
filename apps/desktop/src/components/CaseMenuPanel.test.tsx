import { fireEvent, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { CaseMenuData } from "@/lib/case-menu";
import { renderAt } from "@/test-utils";
import { CaseMenuPanel, MenuPanel } from "./CaseMenuPanel";

const data: CaseMenuData = {
  subject: "Action required",
  from: "Payroll <p@x.example>",
  to: "j@y.example",
  date: "Mon 30 Nov 2026",
  messageId: "<abc.123@x.example>",
  file: "abcd1234.eml",
  size: 49766,
  score: 82,
  verdict: "phishing",
  risks: 6,
  cautions: 3,
};

function setup() {
  const fns = {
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

test("shows subject, header facts and the risk card; no auth chips or SHA", async () => {
  await setup().ready;
  expect(await screen.findByRole("heading", { name: "Subject" })).toBeInTheDocument();
  expect(screen.getByText("Action required")).toBeInTheDocument();
  const facts = (label: string) => screen.getByText(label).nextElementSibling;
  expect(facts("Message-ID")).toHaveTextContent("<abc.123@x.example>");
  expect(facts("File name")).toHaveTextContent("abcd1234.eml");
  expect(facts("File size")).toHaveTextContent("48.6 KB");
  const risk = screen.getByRole("region", { name: "Estimated risk" });
  expect(within(risk).getByRole("img", { name: "Score 82 of 100" })).toBeInTheDocument();
  expect(within(risk).getByText("Likely phishing")).toBeInTheDocument();
  expect(within(risk).getByText("6 risks · 3 cautions")).toBeInTheDocument();
  expect(screen.queryByText(/SPF|SHA-256|attachments ·/)).toBeNull();
});

test("missing Message-ID and size show a dash", async () => {
  await renderAt(
    "/case/abc/body",
    <CaseMenuPanel
      data={{ ...data, messageId: "", size: null }}
      onExport={vi.fn()}
      onCopyIocs={vi.fn()}
      onDownload={vi.fn()}
      onRunAgain={vi.fn()}
      onOpenAnother={vi.fn()}
      onDelete={vi.fn()}
      onClose={vi.fn()}
    />,
  );
  expect((await screen.findByText("Message-ID")).nextElementSibling).toHaveTextContent("—");
  expect(screen.getByText("File size").nextElementSibling).toHaveTextContent("—");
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
