import { expect, test } from "@playwright/test";

test("shows the app shell with mocked IPC", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Email Analyser" })).toBeVisible();
});
