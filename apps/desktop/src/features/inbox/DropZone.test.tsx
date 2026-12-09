import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { DropZone } from "./DropZone";

test("shows the size limit and opens the picker by keyboard-reachable button", () => {
  const onChoose = vi.fn();
  render(<DropZone onChoose={onChoose} pending={false} />);
  expect(screen.getByText(/up to 50 MB/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Choose file" }));
  expect(onChoose).toHaveBeenCalledOnce();
});

test("swallows a drop without reading it", () => {
  render(<DropZone onChoose={vi.fn()} pending={false} />);
  const zone = screen.getByRole("region", { name: "Drop an .eml file here" });
  const over = fireEvent.dragOver(zone);
  const drop = fireEvent.drop(zone);
  expect(over).toBe(false); // preventDefault called
  expect(drop).toBe(false);
});

test("shows progress and disables the picker while importing", () => {
  render(<DropZone onChoose={vi.fn()} pending />);
  expect(screen.getByRole("button", { name: "Importing…" })).toBeDisabled();
  expect(screen.getByRole("region", { name: "Drop an .eml file here" })).toHaveAttribute(
    "aria-busy",
    "true",
  );
});
