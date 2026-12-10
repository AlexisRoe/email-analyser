import { RouterProvider } from "@tanstack/react-router";
import { act, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { mockCommands } from "@/ipc/bindings";
import { mockMatchMedia, queryWrapper } from "@/test-utils";
import { router } from "./router";

async function goto(to: string) {
  await act(() => router.navigate({ to }));
}

test("every route renders its page inside the shell", async () => {
  mockMatchMedia(false);
  mockCommands({ listMessages: () => [] });
  const Wrapper = queryWrapper();
  render(
    <Wrapper>
      <RouterProvider router={router} />
    </Wrapper>,
  );
  expect(
    await screen.findByRole("heading", { name: "Open an email to inspect it" }),
  ).toBeInTheDocument();
  expect(screen.queryByText("Analysis runs on this computer")).not.toBeInTheDocument();
  expect(screen.queryByRole("navigation", { name: "Case sections" })).not.toBeInTheDocument();

  await goto("/settings");
  expect(await screen.findByRole("heading", { name: "Settings" })).toBeInTheDocument();

  await goto("/case/abc");
  expect(await screen.findByRole("heading", { name: "Body" })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/case/abc/body");
  expect(screen.queryByText(/Nothing in this email has been loaded/)).not.toBeInTheDocument();

  for (const [path, name] of [
    ["dashboard", "Dashboard"],
    ["headers", "Headers"],
    ["attachments", "Attachments"],
    ["iocs", "IOCs"],
  ] as const) {
    await goto(`/case/abc/${path}`);
    expect(await screen.findByRole("heading", { name })).toBeInTheDocument();
  }
});
