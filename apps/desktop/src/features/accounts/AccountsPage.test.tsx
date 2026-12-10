import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { screen } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import { createDemoBackend } from "@/demo/backend";
import { mockCommands } from "@/ipc/bindings";
import { renderAt } from "@/test-utils";
import { AccountsPage } from "./AccountsPage";

beforeEach(() => {
  localStorage.clear();
  mockCommands(createDemoBackend({ storage: localStorage }));
});

test("one card per provider", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await renderAt(
    "/accounts",
    <QueryClientProvider client={client}>
      <AccountsPage />
    </QueryClientProvider>,
  );
  expect(screen.getByRole("heading", { name: "Accounts" })).toBeVisible();
  expect(screen.getByRole("region", { name: "Gmail" })).toBeVisible();
  expect(screen.getByRole("region", { name: "Microsoft 365 / Outlook.com" })).toBeVisible();
  expect(await screen.findAllByRole("link", { name: "Open Settings" })).toHaveLength(2);
});
