import { expect, test } from "@playwright/test";

test("shows the app shell with mocked IPC", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Email Analyser" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "All cases" })).toBeVisible();
  await expect(page.getByText("Analysis runs on this computer")).toBeVisible();
});

test("navigates to Settings and shows the VirusTotal notice", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("Lookups go to VirusTotal (Google).");
});

test("case route redirects to Body and tabs navigate", async ({ page }) => {
  await page.goto("/case/abc");
  await expect(page).toHaveURL(/\/case\/abc\/body$/);
  const nav = page.getByRole("navigation", { name: "Case sections" });
  await expect(nav.getByRole("link", { name: "Body" })).toHaveAttribute("aria-current", "page");
  for (const name of ["Headers", "Attachments", "IOCs"]) {
    await nav.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(nav.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
  }
  await expect(
    page.getByText("Nothing in this email has been loaded from the internet."),
  ).toBeVisible();
});

test("case menu leads to All cases", async ({ page }) => {
  await page.goto("/case/abc/body");
  await page.getByRole("button", { name: "Case menu" }).click();
  await page.getByRole("menuitem", { name: /All cases/ }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("theme choice applies and persists across reloads", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("radio", { name: "Light" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});
