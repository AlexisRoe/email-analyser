import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { ImportError } from "./ImportError";

test("renders nothing without a message", () => {
  render(<ImportError message={null} />);
  expect(screen.queryByRole("alert")).toBeNull();
});

test("shows the message as plain text in an alert", () => {
  render(<ImportError message="<b>bad</b>" />);
  const alert = screen.getByRole("alert");
  expect(alert).toHaveTextContent("Import failed");
  expect(alert).toHaveTextContent("<b>bad</b>");
});
