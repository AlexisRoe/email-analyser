import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { ImportButton } from "./ImportButton";

test("calls onImport when pressed", () => {
  const onImport = vi.fn();
  render(<ImportButton onImport={onImport} pending={false} />);
  fireEvent.click(screen.getByRole("button", { name: "Open .eml files…" }));
  expect(onImport).toHaveBeenCalledOnce();
});

test("is disabled while an import runs", () => {
  render(<ImportButton onImport={vi.fn()} pending />);
  expect(screen.getByRole("button", { name: "Open .eml files…" })).toBeDisabled();
});
