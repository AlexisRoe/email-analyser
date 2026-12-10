import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { SecretField } from "./SecretField";
import { vtKeySchema } from "./schemas";

function setup(onSubmit: (s: string) => Promise<unknown>) {
  render(
    <SecretField
      id="k"
      label="API key"
      hint="Write-only"
      placeholder="Paste"
      submitLabel="Store key"
      schema={vtKeySchema}
      onSubmit={onSubmit}
    />,
  );
  return screen.getByLabelText("API key") as HTMLInputElement;
}

test("masked, no autofill; submits the trimmed secret and clears the field", async () => {
  const onSubmit = vi.fn().mockResolvedValue("1234");
  const input = setup(onSubmit);
  expect(input).toHaveAttribute("type", "password");
  expect(input).toHaveAttribute("autocomplete", "off");
  fireEvent.change(input, { target: { value: " abc1234 " } });
  fireEvent.click(screen.getByRole("button", { name: "Store key" }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalledWith("abc1234"));
  await waitFor(() => expect(input.value).toBe(""));
});

test("clears the field even when storing fails", async () => {
  const input = setup(() => Promise.resolve(false));
  fireEvent.change(input, { target: { value: "abc1234" } });
  fireEvent.click(screen.getByRole("button", { name: "Store key" }));
  await waitFor(() => expect(input.value).toBe(""));
});

test("invalid secret: error shown, nothing submitted", async () => {
  const onSubmit = vi.fn();
  const input = setup(onSubmit);
  fireEvent.change(input, { target: { value: "has space" } });
  fireEvent.click(screen.getByRole("button", { name: "Store key" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Letters and digits only");
  expect(onSubmit).not.toHaveBeenCalled();
});
