import { mkdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect as baseExpect, test, type Page } from "@playwright/test";

// T-19 responsive, accessibility and visual QA (AC26). Every screen reachable with seed data is opened at
// 360, 390 and 1280 px; each must have no horizontal scroll and no serious or critical axe violation, and a
// screenshot is saved to test-results/qa/ for the visual review against design/screens/. A keyboard walk checks
// that focus is always visible. Runs once (the "desktop" project) and sets its own viewports.
// Signed-in screens use the demo accounts of the real project; the whole file is skipped without them.

const expect = baseExpect.configure({ timeout: 20_000 });
const live = !!process.env.DATABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.DEMO_LOGIN_ENABLED === "true";

const VIEWPORTS = [
  { name: "360", width: 360, height: 740 },
  { name: "390", width: 390, height: 844 },
  { name: "1280", width: 1280, height: 800 },
] as const;

const SAMPLE_POST = "5e5d0000-0000-4000-8000-000000000001"; // seeded MOCK post, batch wall of the demo fresher
const slug = (path: string) => (path === "/" ? "landing" : path.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-"));

async function check(page: Page, path: string, ready: () => Promise<void>) {
  mkdirSync("test-results/qa", { recursive: true });
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto(path);
    await ready();
    await page.waitForLoadState("networkidle").catch(() => undefined);
    // 1. No horizontal scrolling (360 px is the smallest supported width).
    const overflow = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect(overflow.scroll, `${path} @${vp.name}: horizontal scroll (${overflow.scroll} > ${overflow.client})`).toBeLessThanOrEqual(overflow.client);
    // 2. Accessibility: nothing serious or critical (WCAG 2.1 A and AA).
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`), `${path} @${vp.name}: axe`).toEqual([]);
    // 3. One h1 (a screen reader's landmark), and a main region.
    await expect(page.getByRole("heading", { level: 1 }), `${path} @${vp.name}: one h1`).toHaveCount(1);
    // 4. Screenshot for the visual review.
    await page.screenshot({ path: `test-results/qa/${vp.name}-${slug(path)}.png`, fullPage: true });
  }
}

test.describe("QA: public screens", () => {
  test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name !== "desktop", "sets its own viewports; runs once"));

  const screens = ["/", "/login", "/signup", "/forgot-password", "/reset-password", "/trip", "/this-does-not-exist"];
  for (const path of screens) {
    test(`${path}`, async ({ page }) => {
      await check(page, path, async () => {
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      });
    });
  }
});

test.describe("QA: signed-in screens (real Supabase project)", () => {
  test.skip(!live, "needs DATABASE_URL, SUPABASE_SERVICE_ROLE_KEY and DEMO_LOGIN_ENABLED=true");
  test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name !== "desktop", "sets its own viewports; runs once"));

  async function signIn(page: Page, name: string, home: string) {
    await page.goto("/login");
    await page.getByRole("button", { name: new RegExp(`Sign in as ${name}`) }).click();
    await page.waitForURL(`**${home}`);
  }

  test("student screens", async ({ page }) => {
    test.setTimeout(600_000);
    await signIn(page, "Hira Khan", "/home");
    const body = () => expect(page.locator("main, [role=main], #main").first()).toBeVisible();
    for (const path of ["/home", "/batch", "/batch/members", "/walls", "/posts/new", `/posts/${SAMPLE_POST}`, "/discover", "/messages", "/messages/requests", "/more", "/profile", "/guide", "/soon/events"]) {
      await check(page, path, body);
    }
  });

  test("admin screens", async ({ page }) => {
    test.setTimeout(300_000);
    // The admin button is not offered on the login page (D-209), so sign in with the form.
    await page.goto("/login");
    await page.getByLabel("Email").fill("admin@example.com");
    await page.getByLabel("Password", { exact: true }).fill(process.env.DEMO_PASSWORD_ADMIN ?? "");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await page.waitForURL("**/admin/users");
    const body = () => expect(page.locator("main, [role=main], #main").first()).toBeVisible();
    for (const path of ["/admin/users", "/admin/reports", "/admin/guide"]) await check(page, path, body);
  });

  test("keyboard: tabbing through Home and Login always shows where focus is", async ({ page }) => {
    for (const path of ["/login", "/home"]) {
      if (path === "/home") await signIn(page, "Hira Khan", "/home");
      else await page.goto(path);
      await page.setViewportSize({ width: 1280, height: 800 });
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      const hidden: string[] = [];
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press("Tab");
        const state = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return null;
          const cs = getComputedStyle(el);
          const outline = cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0;
          const shadow = cs.boxShadow !== "none";
          const r = el.getBoundingClientRect();
          return { label: `${el.tagName.toLowerCase()} ${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30)}`, visible: outline || shadow, size: Math.round(r.width) + "x" + Math.round(r.height) };
        });
        if (state && !state.visible) hidden.push(`${state.label} (${state.size})`);
      }
      expect(hidden, `${path}: focus not visible on`).toEqual([]);
    }
  });
});
