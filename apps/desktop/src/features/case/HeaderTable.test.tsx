import { render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { HeaderTable, VIRTUALISE_ABOVE } from "./HeaderTable";
import type { TableRow } from "./headers-model";

afterEach(() => {
  vi.restoreAllMocks();
});

const row = (index: number, over: Partial<TableRow> = {}): TableRow => ({
  index,
  name: `X-Test-${index}`,
  value: `value ${index}`,
  group: null,
  flag: null,
  tone: null,
  ...over,
});

test("renders every row up to the limit, values as text, flagged cells tinted", () => {
  const hostile = '<img src=x onerror="alert(1)">';
  const rows = [
    row(0, {
      name: "Reply-To",
      value: hostile,
      group: "Identity",
      flag: "Other domain",
      tone: "risk",
    }),
    ...Array.from({ length: VIRTUALISE_ABOVE - 1 }, (_, i) => row(i + 1)),
  ];
  const { container } = render(<HeaderTable rows={rows} focused={[0]} />);
  expect(screen.getAllByRole("row")).toHaveLength(VIRTUALISE_ABOVE + 1);
  expect(container.querySelector("img")).toBeNull();
  const value = screen.getByText(hostile);
  expect(value).toHaveClass("bg-risk-soft");
  const flagged = screen.getByRole("row", { name: /Reply-To/ });
  expect(within(flagged).getByText("Other domain")).toHaveClass("text-risk");
  expect(flagged).toHaveClass("bg-accent");
});

test("virtualises above the limit: only a window of rows is in the DOM", () => {
  // jsdom has no layout: a 600 px viewport and 52 px rows.
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(52);
  const rows = Array.from({ length: 1000 }, (_, i) => row(i));
  render(<HeaderTable rows={rows} focused={[]} />);
  const shown = screen.getAllByRole("row").length;
  expect(shown).toBeGreaterThan(1);
  expect(shown).toBeLessThan(100);
  expect(screen.getByRole("table")).toHaveAttribute("aria-rowcount", "1001");
  expect(screen.getByText("X-Test-0")).toBeInTheDocument();
  expect(screen.queryByText("X-Test-999")).toBeNull();
});

test("empty result", () => {
  render(<HeaderTable rows={[]} focused={[]} />);
  expect(screen.getByText("No header matches these filters.")).toBeInTheDocument();
});
