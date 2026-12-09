import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { DemoOffer } from "./DemoOffer";

test("starts demo on click", () => {
  const onStart = vi.fn();
  render(<DemoOffer onStart={onStart} />);
  fireEvent.click(screen.getByRole("button", { name: "Try demo data" }));
  expect(onStart).toHaveBeenCalledOnce();
});
