import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { SubBar } from "./SubBar";

test("renders tabs and actions in a sticky bar", () => {
  render(<SubBar actions={<button type="button">Act</button>}>tabs</SubBar>);
  const bar = screen.getByText("tabs");
  expect(bar).toHaveClass("sticky", "-top-6");
  expect(screen.getByRole("button", { name: "Act" })).toBeInTheDocument();
});
