import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { DemoCard } from "./DemoCard";

test("toggles demo", () => {
  const onChange = vi.fn();
  render(<DemoCard enabled={false} locked={false} onChange={onChange} />);
  const toggle = screen.getByRole("switch", { name: "Use demo data" });
  expect(toggle).not.toBeChecked();
  fireEvent.click(toggle);
  expect(onChange).toHaveBeenCalledWith(true);
});

test("locked: on and disabled, with the reason", () => {
  render(<DemoCard enabled locked onChange={() => undefined} />);
  expect(screen.getByRole("switch", { name: "Use demo data" })).toBeChecked();
  expect(screen.getByRole("switch", { name: "Use demo data" })).toBeDisabled();
  expect(screen.getByText("Always on in the browser preview.")).toBeVisible();
});
