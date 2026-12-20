import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// T-04 app shell, More, coming soon, errors, no-access and landing (AC25, AC24).
// Visitor checks run everywhere; the signed-in tour needs the real project (demo login).

const live = !!process.env.DATABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.DEMO_LOGIN_ENABLED === "true";

async function noSeriousAxe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test("S01 landing: headline, calls to action, no serious axe violations", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("KU Connect · Meet your batch before day one");
  await expect(page.getByRole("heading", { level: 1, name: "Meet your batch before day one." })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Find my batch" })).toHaveAttribute("href", "/signup");
  await expect(page.getByRole("link", { name: "Plan my trip to KU" })).toHaveAttribute("href", "/trip");
  await noSeriousAxe(page);
});

test("visitor: protected pages go to log in; Trip opens with the public header (no tab bar)", async ({ page }) => {
  // Without Supabase settings (CI) the proxy passes through and the APIs refuse instead, so the
  // redirect is only checked against the real project.
  if (live) {
    await page.goto("/more");
    await expect(page).toHaveURL(/\/login/);
  }
  await page.goto("/trip");
  await expect(page.getByRole("link", { name: "Sign up" })).toBeVisible();
  await expect(page.locator(".kc-app-tabs")).toHaveCount(0);
});

test("S23 404 for an unknown page", async ({ page }) => {
  const res = await page.goto("/this-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page took a wrong turn" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go to Home" })).toHaveAttribute("href", "/");
  await noSeriousAxe(page);
});

test.describe("signed in (real Supabase project)", () => {
  test.skip(!live, "needs DATABASE_URL, SUPABASE_SERVICE_ROLE_KEY and DEMO_LOGIN_ENABLED=true");

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Sign in as Hira Khan/ }).click();
    await page.waitForURL("**/home");
  });

  test("AC25: every tab opens a page, and the current tab is marked", async ({ page, viewport }) => {
    const phone = (viewport?.width ?? 1280) < 960;
    const nav = phone ? page.locator(".kc-app-tabs") : page.getByRole("complementary").getByRole("navigation", { name: "Main" });
    for (const [label, path] of [
      ["My batch", "/batch"],
      ["Walls", "/walls"],
      ["Trip", "/trip"],
      ["More", "/more"],
      ["Home", "/home"],
    ] as const) {
      await nav.getByRole("link", { name: label, exact: true }).click();
      await page.waitForURL(`**${path}`);
      await expect(nav.getByRole("link", { name: label, exact: true })).toHaveAttribute("aria-current", "page");
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    }
  });

  test("AC25: every More item opens; coming-soon modules show the coming-soon page", async ({ page }) => {
    test.setTimeout(90_000); // nine page loads against the Mumbai project
    await page.goto("/more");
    await expect(page.getByRole("heading", { level: 1, name: "More" })).toBeVisible();
    await noSeriousAxe(page);
    const main = page.getByRole("main");
    for (const [label, heading] of [
      ["First things first", "First things first"],
      ["Profile and settings", "Profile and settings"],
      ["Discover students", "Discover"],
    ] as const) {
      await page.goto("/more");
      await main.getByRole("link", { name: new RegExp(`^${label}`) }).click();
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    }
    for (const title of ["Events", "Marketplace", "Lost and found", "Student deals", "GPA calculator", "Mentorship"]) {
      await page.goto("/more");
      await main.getByRole("link", { name: new RegExp(`^${title}`) }).click();
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.locator(".kc-tag-stamp", { hasText: "Coming soon" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Back to More" })).toHaveAttribute("href", "/more");
    }
    await page.goto("/soon/not-a-feature");
    await expect(page.getByRole("heading", { name: "This page took a wrong turn" })).toBeVisible();
  });

  test("AC24: a student opening an admin page sees no-access inside the app", async ({ page }) => {
    await page.goto("/admin/users");
    await expect(page.getByRole("heading", { name: "You don't have access" })).toBeVisible({ timeout: 15_000 }); // waits for /api/me (Mumbai)
    await expect(page.getByText("Admin pages are only for the KU Connect admin.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to Home" })).toHaveAttribute("href", "/home");
  });
  test("S07 batchmates and S13 Discover: content, no serious axe violations (T-07)", async ({ page }) => {
    await page.goto("/batch/members");
    await expect(page.getByRole("heading", { level: 1, name: /BSCS/ })).toBeVisible({ timeout: 15_000 }); // API trip to Mumbai
    await expect(page.getByText("You", { exact: true })).toBeVisible(); // Hira is in her own batch
    await noSeriousAxe(page);
    await page.goto("/discover");
    await expect(page.getByRole("heading", { name: "Meet people outside your batch" })).toBeVisible();
    await page.getByLabel("Search students by name").fill("Bilal Ahmed");
    await expect(page.getByText(/1 student/)).toBeVisible({ timeout: 15_000 });
    await noSeriousAxe(page);
  });
});
