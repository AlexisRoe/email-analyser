import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { VirusTotalCard } from "./VirusTotalCard";

function setup(keyHint: string | null, ready = true) {
  const props = { onSaveKey: vi.fn(), onRemoveKey: vi.fn(), onAuto: vi.fn() };
  render(<VirusTotalCard keyHint={keyHint} autoHash autoDomain={false} ready={ready} {...props} />);
  return props;
}

test("no key: notice, nothing looked up, no remove", () => {
  setup(null);
  expect(screen.getByText(/Lookups go to VirusTotal/)).toBeVisible();
  expect(screen.getByText("No key: nothing is looked up.")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Remove key" })).toBeNull();
});

test("stored key: hint and remove; toggles report their field", () => {
  const p = setup("1234");
  expect(screen.getByText("Key stored, ends in 1234")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Remove key" }));
  expect(p.onRemoveKey).toHaveBeenCalled();
  fireEvent.click(screen.getByRole("switch", { name: "Look up attachment hashes automatically" }));
  expect(p.onAuto).toHaveBeenCalledWith("reputation_auto_hash", false);
  fireEvent.click(screen.getByRole("switch", { name: "Look up link domains automatically" }));
  expect(p.onAuto).toHaveBeenCalledWith("reputation_auto_domain", true);
});

test("toggles disabled until loaded", () => {
  setup(null, false);
  expect(screen.getByRole("switch", { name: "Look up link domains automatically" })).toBeDisabled();
});
