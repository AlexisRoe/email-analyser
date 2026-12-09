import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { ThemeToggle } from "./ThemeToggle";

test("marks the current theme and reports a change", () => {
  const onChange = vi.fn();
  render(<ThemeToggle theme="system" onChange={onChange} />);
  expect(screen.getByRole("radio", { name: "System" })).toBeChecked();
  fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
  expect(onChange).toHaveBeenCalledWith("dark");
});

test("ignores deselecting the current theme", () => {
  const onChange = vi.fn();
  render(<ThemeToggle theme="light" onChange={onChange} />);
  fireEvent.click(screen.getByRole("radio", { name: "Light" }));
  expect(onChange).not.toHaveBeenCalled();
});
