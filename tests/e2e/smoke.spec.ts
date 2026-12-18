import { expect, test } from "@playwright/test";

// Smoke test: the app builds, starts and serves the landing page (S01, T-04).
test("root page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/KU Connect/);
  await expect(page.getByRole("heading", { level: 1, name: "Meet your batch before day one." })).toBeVisible();
});
