import { expect, test } from "@playwright/test";

test("shows the app shell with mocked IPC", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Case menu" }).click();
  const menu = page.getByRole("dialog");
  await expect(menu.getByRole("heading", { name: "Recent cases" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Export report" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Open an email to inspect it" })).toBeVisible();
});

test("navigates to Settings and shows the VirusTotal notice", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await page.getByRole("tab", { name: "Integrations" }).click();
  await expect(page.getByRole("alert")).toContainText("Lookups go to VirusTotal (Google).");
});

test("case route redirects to Body and tabs navigate", async ({ page }) => {
  await page.goto("/case/abc");
  await expect(page).toHaveURL(/\/case\/abc\/body$/);
  const nav = page.getByRole("navigation", { name: "Case sections" });
  await expect(nav.getByRole("link", { name: "Body" })).toHaveAttribute("aria-current", "page");
  for (const name of ["Dashboard", "Headers", "Attachments", "IOCs"]) {
    await nav.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(nav.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
  }
  await expect(
    page.getByText("Nothing in this email has been loaded from the internet."),
  ).toHaveCount(0);
});

test("case menu leads to All cases", async ({ page }) => {
  await page.goto(`/case/${"dec0de01".repeat(8)}/body`);
  await page.getByRole("button", { name: "Case menu" }).click();
  await page.getByRole("link", { name: /All cases/ }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("theme choice applies and persists across reloads", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("radio", { name: "Light" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("demo badge is always visible and demo cannot be switched off in the preview", async ({
  page,
}) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Demo data: show details" }).click();
  await expect(page.getByText(/made-up emails kept in memory only/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Exit demo" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: "Demo mode" }).click();
  const toggle = page.getByRole("switch", { name: "Use demo data" });
  await expect(toggle).toBeChecked();
  await expect(toggle).toBeDisabled();
});

test("demo backend answers over the real bindings", async ({ page }) => {
  await page.goto("/");
  // The demo bridge is installed before the first render.
  await expect(page.getByRole("heading", { name: "Open an email to inspect it" })).toBeVisible();
  const kinds = await page.evaluate(async () => {
    const call = (cmd: string, args?: object) =>
      // @ts-expect-error Tauri's internal bridge, replaced by the demo backend
      window.__TAURI_INTERNALS__.invoke(cmd, args);
    const list = await call("list_messages", { query: { cursor: null, limit: 10 } });
    return list.map((m: { verdict: string }) => m.verdict);
  });
  expect(kinds).toEqual(["phishing", "clean", "suspicious"]);
});

test("home lists demo cases, filters them and imports into a new case", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Your weekly digest: 5 stories")).toBeVisible();
  await page.getByRole("searchbox", { name: "Search cases" }).fill("planning");
  await expect(page.getByText("Your weekly digest: 5 stories")).toBeHidden();
  await expect(page.getByText("Q4 planning notes")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("button", { name: "Choose file" }).click();
  await expect(page).toHaveURL(/\/case\/[0-9a-f]{64}\/body$/);
});

test("sample case link opens the sample", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "open the sample case" }).click();
  await expect(page).toHaveURL(/\/case\/(dec0de01){8}\/body$/);
});

test("Headers tab: detected cards, route and filtered table", async ({ page }) => {
  await page.goto(`/case/${"dec0de01".repeat(8)}/headers`);
  await expect(
    page.getByRole("heading", { name: "Microsoft Defender flagged this as phishing" }),
  ).toBeVisible();
  await page.getByRole("tab", { name: /Route & authentication/ }).click();
  await expect(page.getByRole("region", { name: "Received hops" })).toContainText("Hop 1");
  await page.getByRole("tab", { name: /All headers/ }).click();
  await page.getByRole("button", { name: "Flagged only" }).click();
  await page.getByRole("searchbox", { name: "Search name or value" }).fill("reply");
  await expect(page.getByText("Showing 1 of 31 headers")).toBeVisible();
  await page.screenshot({ path: "test-results/headers-all.png", fullPage: true });
});

test("Attachments tab: disguised card and paged hex view", async ({ page }) => {
  await page.goto(`/case/${"dec0de01".repeat(8)}/attachments`);
  const card = page.getByRole("article", { name: "Payslip_Nov2026.pdf.html" });
  await expect(card.getByText("Disguised file type")).toBeVisible();
  await page.screenshot({ path: "test-results/attachments.png", fullPage: true });
  await card.getByRole("button", { name: "Inspect contents" }).click();
  const dialog = page.getByRole("dialog", { name: /Contents of/ });
  await expect(dialog.getByText("00000000")).toBeVisible();
  await expect(dialog.getByText("Page 1 of 2")).toBeVisible();
  await expect(dialog).toHaveCSS("opacity", "1");
  await page.screenshot({ path: "test-results/attachments-hex.png" });
  await dialog.getByRole("button", { name: /Next page/ }).click();
  await expect(dialog.getByText("00001000")).toBeVisible();
});

test("IOCs tab: defanged tables, counts and VirusTotal notice", async ({ page }) => {
  await page.goto(`/case/${"dec0de01".repeat(8)}/iocs`);
  await expect(page.getByRole("link", { name: /IOCs\s*16/ })).toBeVisible();
  const links = page.getByRole("table", { name: "Links" });
  await expect(
    links.getByText("hxxps://contoso-hr-portal[.]test/login?session=8f3a"),
  ).toBeVisible();
  await expect(page.locator("main a[href^='http']")).toHaveCount(0);
  await page.screenshot({ path: "test-results/iocs-links.png", fullPage: true });
  await links.getByRole("button", { name: /Check URL hxxps:\/\/short/ }).click();
  const notice = page.getByRole("dialog", { name: "Look up on VirusTotal?" });
  await expect(notice).toBeVisible();
  await notice.getByRole("button", { name: "Cancel" }).click();
  for (const [tab, shot] of [
    ["Domains", "iocs-domains"],
    ["IP addresses", "iocs-ips"],
    ["Images", "iocs-images"],
  ] as const) {
    await page.getByRole("tab", { name: new RegExp(tab) }).click();
    await expect(page.getByRole("heading", { name: `Findings in ${tab}` })).toBeVisible();
    await page.screenshot({ path: `test-results/${shot}.png`, fullPage: true });
  }
});

test("Settings persist in demo; secrets show only a hint; Accounts connect", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("tab", { name: "Integrations" }).click();
  const key = page.getByLabel("API key");
  await key.fill("abcdef123456");
  await page.getByRole("button", { name: "Store key" }).click();
  await expect(page.getByText("Key stored, ends in 3456")).toBeVisible();
  await expect(key).toHaveValue("");
  await page.getByRole("tab", { name: "Privacy & retention" }).click();
  await page.getByLabel("Application logs").fill("30");
  await page
    .getByRole("region", { name: "Privacy & retention" })
    .getByRole("button", { name: "Save" })
    .click();
  await page.getByRole("tab", { name: "Integrations" }).click();
  await page.getByLabel("Gmail client ID").fill("123-abc.apps.googleusercontent.com");
  await page
    .getByRole("region", { name: "Integrations" })
    .getByRole("button", { name: "Save" })
    .first()
    .click();
  await expect(page.getByRole("button", { name: "Remove", exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole("tab", { name: "Privacy & retention" }).click();
  await expect(page.getByLabel("Application logs")).toHaveValue("30");
  await page.getByRole("tab", { name: "Integrations" }).click();
  await expect(page.getByText("Key stored, ends in 3456")).toBeVisible();

  await page.goto("/accounts");
  const gmail = page.getByRole("region", { name: "Gmail" });
  await gmail.getByRole("button", { name: "Connect" }).click();
  await expect(gmail.getByText(/Connected as analyst@example.com/)).toBeVisible();
  await gmail.getByRole("button", { name: "Disconnect" }).click();
  await expect(gmail.getByRole("button", { name: "Connect" })).toBeVisible();
});

test("logo menu: case menu on Settings reached from a case; recent cases, then empty", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: /Action required/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/case\//);
  await page.getByRole("button", { name: "Case menu" }).click();
  await page.getByRole("link", { name: /Settings/ }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await page.getByRole("button", { name: "Case menu" }).click();
  await expect(page.getByRole("region", { name: "Estimated risk" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Export report" })).toBeEnabled();
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: "Erase data" }).click();
  await page.getByRole("button", { name: "Erase…" }).last().click();
  await page.getByRole("button", { name: "Erase", exact: true }).click();
  await page.getByRole("button", { name: "Case menu" }).click();
  await expect(page.getByText("No cases yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Export report" })).toBeDisabled();
});
