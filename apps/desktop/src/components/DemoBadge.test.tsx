import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { DemoBadge } from "./DemoBadge";

test("badge says Demo; details explain the data, no exit when locked", () => {
  render(<DemoBadge />);
  const badge = screen.getByRole("button", { name: "Demo data: show details" });
  expect(badge).toHaveTextContent("Demo");
  fireEvent.click(badge);
  expect(screen.getByText(/made-up emails kept in memory only/)).toBeVisible();
  expect(screen.queryByRole("button", { name: "Exit demo" })).toBeNull();
});

test("offers to exit when allowed", () => {
  const onExit = vi.fn();
  render(<DemoBadge onExit={onExit} />);
  fireEvent.click(screen.getByRole("button", { name: "Demo data: show details" }));
  fireEvent.click(screen.getByRole("button", { name: "Exit demo" }));
  expect(onExit).toHaveBeenCalledOnce();
});
