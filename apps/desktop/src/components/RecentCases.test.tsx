import { fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { CaseRow } from "@/features/inbox/cases";
import { renderAt } from "@/test-utils";
import { RecentCases } from "./RecentCases";

const row = (id: string): CaseRow => ({
  id,
  title: `Subject ${id}`,
  from: `${id}@example.invalid`,
  tone: "risk",
  verdictLabel: "Likely phishing",
  status: "done",
  dateText: "Today 14:02",
  labels: [],
});

test("loading", async () => {
  await renderAt("/", <RecentCases rows={null} total={0} onNavigate={() => {}} />);
  expect(await screen.findByText("Loading cases…")).toBeInTheDocument();
});

test("no cases yet: points to the inbox", async () => {
  const onNavigate = vi.fn();
  await renderAt("/settings", <RecentCases rows={[]} total={0} onNavigate={onNavigate} />);
  expect(await screen.findByText("No cases yet.")).toBeInTheDocument();
  const link = screen.getByRole("link", { name: "Open an email to inspect it" });
  expect(link).toHaveAttribute("href", "/");
  fireEvent.click(link);
  expect(onNavigate).toHaveBeenCalledOnce();
});

test("lists cases with sender and links to them; more cases link to the inbox", async () => {
  await renderAt("/", <RecentCases rows={[row("a"), row("b")]} total={7} onNavigate={() => {}} />);
  const link = await screen.findByRole("link", { name: /Subject a/ });
  expect(link).toHaveAttribute("href", "/case/a/body");
  expect(link).toHaveTextContent("a@example.invalid");
  expect(screen.getByRole("link", { name: "Show all cases (7)" })).toHaveAttribute("href", "/");
});

test("no 'show all' when every case is listed", async () => {
  await renderAt("/", <RecentCases rows={[row("a")]} total={1} onNavigate={() => {}} />);
  await screen.findByRole("link", { name: /Subject a/ });
  expect(screen.queryByRole("link", { name: /Show all cases/ })).toBeNull();
});
