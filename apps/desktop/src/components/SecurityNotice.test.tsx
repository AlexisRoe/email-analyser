import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { VT_WARNING } from "@/lib/notices";
import { SecurityNotice } from "./SecurityNotice";

test("shows title and exact wording in an alert", () => {
  render(<SecurityNotice title="VirusTotal">{VT_WARNING}</SecurityNotice>);
  const alert = screen.getByRole("alert");
  expect(alert).toHaveTextContent("VirusTotal");
  expect(alert).toHaveTextContent(VT_WARNING);
});
