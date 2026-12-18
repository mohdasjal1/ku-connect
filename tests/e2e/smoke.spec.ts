import { expect, test } from "@playwright/test";

// T-00 smoke test: the app builds, starts and serves the root page.
test("root page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("KU Connect");
  await expect(page.getByRole("heading", { level: 1, name: "KU Connect" })).toBeVisible();
});
