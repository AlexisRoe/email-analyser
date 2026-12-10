import { render, screen } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import { createDemoBackend } from "@/demo/backend";
import { mockCommands } from "@/ipc/bindings";
import { mockMatchMedia, queryWrapper } from "@/test-utils";
import { SettingsPage } from "./SettingsPage";

beforeEach(() => {
  localStorage.clear();
  mockMatchMedia(false);
  mockCommands(createDemoBackend({ storage: localStorage }));
});

test("shows every section with its nav link", async () => {
  const Wrapper = queryWrapper();
  render(
    <Wrapper>
      <SettingsPage />
    </Wrapper>,
  );
  for (const name of [
    "Appearance",
    "Integrations",
    "Privacy & retention",
    "Erase data",
    "Tracked header groups",
    "Demo mode",
    "About",
  ]) {
    expect(screen.getByRole("region", { name })).toBeInTheDocument();
    expect(screen.getByRole("link", { name })).toBeInTheDocument();
  }
  expect(await screen.findByLabelText("Raw email (.eml)")).toHaveValue(30);
  expect(await screen.findByDisplayValue(/Authentication-Results/)).toBeInTheDocument();
  expect(screen.getByText(/Lookups go to VirusTotal/)).toBeVisible();
});
