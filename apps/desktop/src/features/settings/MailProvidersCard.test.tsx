import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { MailProvidersCard } from "./MailProvidersCard";

test("saves a trimmed client ID per provider and removes a stored one", async () => {
  const onSave = vi.fn().mockResolvedValue(true);
  render(<MailProvidersCard clientIds={{ gmail: null, microsoft: "abc" }} onSave={onSave} />);
  expect(screen.getByLabelText("Microsoft client ID")).toHaveValue("abc");
  fireEvent.change(screen.getByLabelText("Gmail client ID"), { target: { value: " id-1 " } });
  fireEvent.click(screen.getAllByRole("button", { name: "Save" })[0] as HTMLElement);
  await waitFor(() => expect(onSave).toHaveBeenCalledWith("gmail", "id-1"));
  fireEvent.click(screen.getByRole("button", { name: "Remove" }));
  expect(onSave).toHaveBeenCalledWith("microsoft", "");
});

test("invalid client ID: error, not saved", async () => {
  const onSave = vi.fn();
  render(<MailProvidersCard clientIds={{ gmail: null, microsoft: null }} onSave={onSave} />);
  fireEvent.change(screen.getByLabelText("Gmail client ID"), { target: { value: "a/b" } });
  fireEvent.click(screen.getAllByRole("button", { name: "Save" })[0] as HTMLElement);
  expect(await screen.findByText(/Letters, digits/)).toBeVisible();
  expect(onSave).not.toHaveBeenCalled();
});
