import { fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { renderAt } from "@/test-utils";
import { AccountCard, type AccountCardData } from "./AccountCard";

async function setup(data: AccountCardData) {
  const onConnect = vi.fn();
  const onDisconnect = vi.fn();
  await renderAt(
    "/accounts",
    <AccountCard data={data} busy={false} onConnect={onConnect} onDisconnect={onDisconnect} />,
  );
  return { onConnect, onDisconnect };
}

test("no client ID: points to Settings", async () => {
  await setup({ provider: "gmail", hasClientId: false, account: null });
  expect(screen.getByRole("heading", { name: "Gmail" })).toBeVisible();
  expect(screen.getByText(/Read-only \(gmail.readonly\)/)).toBeVisible();
  expect(screen.getByRole("link", { name: "Open Settings" })).toHaveAttribute(
    "href",
    "/settings#integrations",
  );
  expect(screen.queryByRole("button", { name: "Connect" })).toBeNull();
});

test("client ID set: connect", async () => {
  const p = await setup({ provider: "microsoft", hasClientId: true, account: null });
  fireEvent.click(screen.getByRole("button", { name: "Connect" }));
  expect(p.onConnect).toHaveBeenCalled();
});

test("connected: address and disconnect", async () => {
  const p = await setup({
    provider: "gmail",
    hasClientId: true,
    account: { id: "a1", address: "analyst@example.com", since: "1 Jan 2026", needsReauth: false },
  });
  expect(screen.getByText("Connected")).toBeVisible();
  expect(screen.getByText(/Connected as analyst@example.com/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Disconnect" }));
  expect(p.onDisconnect).toHaveBeenCalledWith("a1");
});

test("expired sign-in: warns and offers connect again", async () => {
  const p = await setup({
    provider: "gmail",
    hasClientId: true,
    account: { id: "a1", address: "analyst@example.com", since: "", needsReauth: true },
  });
  expect(screen.getByRole("alert")).toHaveTextContent("Sign-in expired");
  fireEvent.click(screen.getByRole("button", { name: "Connect" }));
  expect(p.onConnect).toHaveBeenCalled();
});
