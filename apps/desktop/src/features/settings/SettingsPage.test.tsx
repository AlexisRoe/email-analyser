import { fireEvent, render, screen, within } from "@testing-library/react";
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

test("one tab per section; each tab shows its section", async () => {
  const Wrapper = queryWrapper();
  render(
    <Wrapper>
      <SettingsPage />
    </Wrapper>,
  );
  const tabs = screen.getByRole("tablist", { name: "Settings sections" });
  for (const name of [
    "Appearance",
    "Integrations",
    "Privacy & retention",
    "Erase data",
    "Tracked header groups",
    "Demo mode",
    "About",
  ]) {
    fireEvent.mouseDown(within(tabs).getByRole("tab", { name }));
    expect(screen.getByRole("region", { name })).toBeInTheDocument();
    expect(screen.getAllByRole("region")).toHaveLength(1);
    if (name === "Integrations") {
      expect(screen.getByText(/Lookups go to VirusTotal/)).toBeVisible();
    }
    if (name === "Privacy & retention") {
      expect(await screen.findByLabelText("Raw email (.eml)")).toHaveValue(30);
    }
    if (name === "Tracked header groups") {
      expect(await screen.findByDisplayValue(/Authentication-Results/)).toBeInTheDocument();
    }
  }
});
