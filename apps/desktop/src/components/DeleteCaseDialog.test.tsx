import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { DeleteCaseDialog } from "./DeleteCaseDialog";

test("asks before deleting; cancel does not confirm", () => {
  const onConfirm = vi.fn();
  const onOpenChange = vi.fn();
  render(<DeleteCaseDialog open onOpenChange={onOpenChange} onConfirm={onConfirm} />);
  expect(screen.getByText("Delete this case?")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onConfirm).not.toHaveBeenCalled();
  expect(onOpenChange).toHaveBeenCalledWith(false);
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  expect(onConfirm).toHaveBeenCalledOnce();
});
