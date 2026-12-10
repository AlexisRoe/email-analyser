import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { DEFAULT_SIEM } from "@/demo/integrations";
import type { SiemSettings } from "@/lib/settings";
import { SiemCard } from "./SiemCard";

function setup(siem: SiemSettings = DEFAULT_SIEM, previewText: string | null = null) {
  const props = {
    onSave: vi.fn().mockResolvedValue(true),
    onSaveToken: vi.fn().mockResolvedValue(true),
    onTest: vi.fn(),
    onPreview: vi.fn(),
  };
  render(<SiemCard siem={siem} tokenHint={null} previewText={previewText} {...props} />);
  return props;
}

test("file target by default; saves the form as SiemSettings", async () => {
  const p = setup();
  expect(screen.getByText(/NDJSON files/)).toBeVisible();
  fireEvent.click(screen.getByRole("switch", { name: "Export analysis results" }));
  fireEvent.click(screen.getByRole("radio", { name: "Pseudonymised" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() =>
    expect(p.onSave).toHaveBeenCalledWith({
      ...DEFAULT_SIEM,
      enabled: true,
      fields: { ...DEFAULT_SIEM.fields, personal_data: "pseudonymised" },
    }),
  );
});

test("syslog: host and port validated; CEF allowed", async () => {
  const p = setup();
  fireEvent.click(screen.getByRole("radio", { name: "Syslog (TLS)" }));
  fireEvent.click(screen.getByRole("radio", { name: "CEF" }));
  fireEvent.change(screen.getByLabelText("Host"), { target: { value: "bad/host" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText(/Host name or IP address/)).toBeVisible();
  fireEvent.change(screen.getByLabelText("Host"), { target: { value: "siem.example.org" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() =>
    expect(p.onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        target: { kind: "syslog", host: "siem.example.org", port: 6514 },
        format: "cef",
      }),
    ),
  );
});

test("https: URL validated, CEF refused, token field is write-only", async () => {
  const p = setup();
  fireEvent.click(screen.getByRole("radio", { name: "HTTPS" }));
  fireEvent.click(screen.getByRole("radio", { name: "CEF" }));
  fireEvent.change(screen.getByLabelText("Collector URL"), {
    target: { value: "https://user@siem.example" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText(/without user name/)).toBeVisible();
  expect(screen.getByText("CEF is only available over syslog.")).toBeVisible();
  expect(p.onSave).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Bearer token")).toHaveAttribute("type", "password");
});

test("test and preview call back; preview renders as plain text", () => {
  const p = setup(DEFAULT_SIEM, '{"<b>x</b>": 1}');
  fireEvent.click(screen.getByRole("button", { name: "Send test event" }));
  fireEvent.click(screen.getByRole("button", { name: "Preview next event" }));
  expect(p.onTest).toHaveBeenCalled();
  expect(p.onPreview).toHaveBeenCalled();
  expect(screen.getByText('{"<b>x</b>": 1}')).toBeVisible();
});
