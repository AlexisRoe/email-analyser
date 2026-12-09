import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { CaseFilters } from "./CaseFilters";
import { NO_FILTERS } from "./cases";

test("search and verdict changes are reported", () => {
  const onChange = vi.fn();
  render(
    <CaseFilters
      filters={NO_FILTERS}
      labels={["hr"]}
      active={false}
      onChange={onChange}
      onReset={vi.fn()}
    />,
  );
  fireEvent.change(screen.getByRole("searchbox", { name: "Search cases" }), {
    target: { value: "pay" },
  });
  expect(onChange).toHaveBeenCalledWith("search", "pay");
  fireEvent.click(screen.getByRole("radio", { name: "Risk" }));
  expect(onChange).toHaveBeenCalledWith("verdict", "risk");
});

test("reset shows only with active filters", () => {
  const onReset = vi.fn();
  const { rerender } = render(
    <CaseFilters
      filters={NO_FILTERS}
      labels={[]}
      active={false}
      onChange={vi.fn()}
      onReset={onReset}
    />,
  );
  expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  rerender(
    <CaseFilters filters={NO_FILTERS} labels={[]} active onChange={vi.fn()} onReset={onReset} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(onReset).toHaveBeenCalledOnce();
});
