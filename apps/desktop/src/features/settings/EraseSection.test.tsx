import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vitest";
import type { EraseRequest } from "@/lib/settings";
import { EraseSection } from "./EraseSection";

// jsdom lacks what Radix Select calls on open.
beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => undefined;
  Element.prototype.scrollIntoView ??= () => undefined;
});

function pick(combobox: string, option: string) {
  fireEvent.keyDown(screen.getByRole("combobox", { name: combobox }), { key: "Enter" });
  fireEvent.click(screen.getByRole("option", { name: option }));
}

function setup(
  pending: EraseRequest | null = null,
  accounts = [] as { id: string; address: string }[],
) {
  const props = { onRequest: vi.fn(), onCancel: vi.fn(), onConfirm: vi.fn() };
  render(
    <EraseSection
      messages={[{ id: "m1", subject: "Invoice" }]}
      accounts={accounts}
      pending={pending}
      {...props}
    />,
  );
  return props;
}

test("everything: requests confirmation", () => {
  const p = setup();
  const buttons = screen.getAllByRole("button", { name: "Erase…" });
  fireEvent.click(buttons[buttons.length - 1] as HTMLElement);
  expect(p.onRequest).toHaveBeenCalledWith({ scope: "all" });
});

test("sender: validated address", async () => {
  const p = setup();
  const input = screen.getByLabelText("Everything from one sender");
  fireEvent.change(input, { target: { value: "not an address" } });
  fireEvent.submit(input.closest("form") as HTMLFormElement);
  expect(await screen.findByText("Enter an email address.")).toBeVisible();
  fireEvent.change(input, { target: { value: "a@example.org" } });
  fireEvent.submit(input.closest("form") as HTMLFormElement);
  await waitFor(() =>
    expect(p.onRequest).toHaveBeenCalledWith({ scope: "sender", address: "a@example.org" }),
  );
});

test("message and account buttons stay disabled until something is chosen", () => {
  setup();
  const [message] = screen.getAllByRole("button", { name: "Erase…" });
  expect(message).toBeDisabled();
  expect(
    screen.getByRole("combobox", { name: "One connected account, with its tokens" }),
  ).toBeDisabled();
});

test("confirm dialog describes what goes", () => {
  const p = setup({ scope: "sender", address: "a@example.org" });
  expect(screen.getByRole("dialog")).toHaveTextContent("Every message from a@example.org.");
  fireEvent.click(screen.getByRole("button", { name: "Erase" }));
  expect(p.onConfirm).toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(p.onCancel).toHaveBeenCalled();
});

test("message and account: pick, then request", () => {
  const p = setup(null, [{ id: "a1", address: "analyst@example.com" }]);
  pick("One message", "Invoice");
  const [message, , account] = screen.getAllByRole("button", { name: "Erase…" });
  fireEvent.click(message as HTMLElement);
  expect(p.onRequest).toHaveBeenCalledWith({ scope: "messages", id: "m1", subject: "Invoice" });
  pick("One connected account, with its tokens", "analyst@example.com");
  fireEvent.click(account as HTMLElement);
  expect(p.onRequest).toHaveBeenCalledWith({
    scope: "account",
    id: "a1",
    address: "analyst@example.com",
  });
});

test("dialog texts for message, account and everything", () => {
  const { unmount } = render(
    <EraseSection
      messages={[]}
      accounts={[]}
      pending={{ scope: "messages", id: "m1", subject: "Invoice" }}
      onRequest={vi.fn()}
      onCancel={vi.fn()}
      onConfirm={vi.fn()}
    />,
  );
  expect(screen.getByRole("dialog")).toHaveTextContent("“Invoice”");
  unmount();
  setup({ scope: "account", id: "a1", address: "analyst@example.com" });
  expect(screen.getByRole("dialog")).toHaveTextContent("The account analyst@example.com");
});

test("everything: dialog text", () => {
  setup({ scope: "all" });
  expect(screen.getByRole("dialog")).toHaveTextContent("Everything the app stores");
});
