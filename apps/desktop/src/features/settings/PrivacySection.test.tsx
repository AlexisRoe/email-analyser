import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { PrivacySection } from "./PrivacySection";

const VALUES = {
  raw_email_days: 30,
  reports_days: 180,
  sanitised_body_days: 7,
  reputation_cache_hours: 24,
  siem_queue_days: 7,
  logs_days: 14,
  auto_lock_minutes: 15,
};

test("seven retention classes; saves numbers", async () => {
  const onSave = vi.fn().mockResolvedValue(true);
  render(<PrivacySection values={VALUES} exporting={false} onSave={onSave} onExport={vi.fn()} />);
  expect(screen.getAllByRole("spinbutton")).toHaveLength(7);
  fireEvent.change(screen.getByLabelText("Raw email (.eml)"), { target: { value: "60" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(onSave.mock.calls[0]?.[0]).toEqual({ ...VALUES, raw_email_days: 60 }));
});

test("out of range: error, not saved", async () => {
  const onSave = vi.fn();
  render(<PrivacySection values={VALUES} exporting={false} onSave={onSave} onExport={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Sanitised body cache"), { target: { value: "31" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Enter a whole number from 1 to 30.")).toBeVisible();
  expect(onSave).not.toHaveBeenCalled();
});

test("export my data", () => {
  const onExport = vi.fn();
  render(<PrivacySection values={VALUES} exporting={false} onSave={vi.fn()} onExport={onExport} />);
  fireEvent.click(screen.getByRole("button", { name: "Export my data" }));
  expect(onExport).toHaveBeenCalled();
});
