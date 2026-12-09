import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { DemoBanner } from "./DemoBanner";

test("states that the data is demo data", () => {
  render(<DemoBanner />);
  expect(screen.getByRole("status")).toHaveTextContent("Demo data");
  expect(screen.queryByRole("button")).toBeNull();
});

test("offers to exit when allowed", () => {
  const onExit = vi.fn();
  render(<DemoBanner onExit={onExit} />);
  fireEvent.click(screen.getByRole("button", { name: "Exit demo" }));
  expect(onExit).toHaveBeenCalledOnce();
});
