import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { poolConfigFromUrl } from "../../src/server/db-config";

// T-03 auth screens. Page + accessibility checks run everywhere (CI has no Supabase secrets).
// The AC1/AC3 flows need the real project: they run only when .env.local (or env) provides it.

const live = !!process.env.DATABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.DEMO_LOGIN_ENABLED === "true";

for (const [path, heading] of [
  ["/login", "Welcome back"],
  ["/signup", "Join your batch"],
  ["/forgot-password", "Reset your password"],
  ["/reset-password", "Set a new password"],
] as const) {
  test(`${path}: one h1, landmarks, no serious or critical axe violations`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toHaveText("A student project, not an official University of Karachi service.");
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
}

test("/reset-password?error=expired shows the expired notice and no form", async ({ page }) => {
  await page.goto("/reset-password?error=expired");
  await expect(page.getByText("This link has expired. Request a new one.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Request a new link" })).toHaveAttribute("href", "/forgot-password");
  // exact: the card itself is labelled "Set a new password", which a substring match would find.
  await expect(page.getByLabel("New password", { exact: true })).toHaveCount(0);
});

test("login form keyboard path: Tab reaches email, password, the show-password eye, then Log in", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Forgot password?" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Password", { exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Show password" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Log in" })).toBeFocused();
});

test.describe("live (real Supabase project)", () => {
  test.skip(!live, "needs DATABASE_URL, SUPABASE_SERVICE_ROLE_KEY and DEMO_LOGIN_ENABLED=true");
  // These tests sign in and create users: run them one at a time.
  test.describe.configure({ mode: "serial" });

  test("AC3: each demo student signs in with one click", async ({ page }) => {
    for (const name of ["Hira Khan", "Bilal Ahmed", "Sana Qureshi", "Usman Raza"]) {
      await page.context().clearCookies();
      await page.goto("/login");
      await page.getByRole("button", { name: new RegExp(`Sign in as ${name}`) }).click();
      await page.waitForURL("**/home");
      // Signed in: the login page now redirects away.
      await page.goto("/login");
      await expect(page).toHaveURL(/\/home$/);
    }
  });

  test("AC1: sign up in 3 steps and land in the batch, no approval", async ({ page }) => {
    const email = `t03-e2e-${randomUUID().slice(0, 8)}@example.com`;
    try {
      await page.goto("/signup");
      await page.getByLabel("Full name").fill("Ayesha Siddiqui");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password", { exact: true }).fill("e2e-password-123");
      await page.getByRole("button", { name: "Continue" }).click();

      await page.getByLabel("Faculty").selectOption({ label: "Faculty of Science" });
      await page.getByLabel("Department").selectOption({ label: "Computer Science (UBIT)" });
      await page.getByLabel("Program").selectOption({ label: "BS Computer Science" });
      await page.getByLabel("Intake year").selectOption("2027");
      await expect(page.getByText("UBIT · BSCS 2027")).toBeVisible();
      await page.getByRole("button", { name: "Continue" }).click();

      const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(2048, 0x20)]);
      await page.locator('input[type="file"]').setInputFiles({ name: "voucher.pdf", mimeType: "application/pdf", buffer: pdf });
      await page.getByRole("button", { name: "Create account" }).click();

      await expect(page.getByRole("heading", { level: 1, name: "You're in, Ayesha." })).toBeVisible({ timeout: 30_000 });
      await expect(page.getByText("UBIT · BSCS")).toBeVisible();
      await expect(page.getByRole("link", { name: "Go to my batch" })).toHaveAttribute("href", "/batch");
      // Active immediately (BR-001): the session works for the API.
      const me = await page.request.get("/api/me");
      expect(me.status()).toBe(200);
      expect((await me.json()).batch.label).toBe("BSCS 2027");
    } finally {
      await removeUser(email);
    }
  });
});

async function removeUser(email: string) {
  const pool = new pg.Pool(poolConfigFromUrl(process.env.DATABASE_URL!));
  const service = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  try {
    const { rows } = await pool.query<{ id: string; file_path: string | null }>(
      "select u.id, v.file_path from users u left join voucher_uploads v on v.user_id = u.id where u.email = $1",
      [email],
    );
    for (const row of rows) {
      if (row.file_path) await service.storage.from("vouchers").remove([row.file_path]);
      await pool.query("delete from voucher_uploads where user_id = $1", [row.id]);
      await pool.query("delete from users where id = $1", [row.id]);
      await service.auth.admin.deleteUser(row.id);
    }
  } finally {
    await pool.end();
  }
}
