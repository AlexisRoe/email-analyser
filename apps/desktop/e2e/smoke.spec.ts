import { expect, test } from "@playwright/test";

test("shows the app shell with mocked IPC", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Email Analyser" })).toBeVisible();
});

test("navigates to Settings and shows the VirusTotal notice", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page.getByRole("link", { name: "Settings" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByRole("alert")).toContainText("Lookups go to VirusTotal (Google).");
});
