import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect as baseExpect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { poolConfigFromUrl } from "../../src/server/db-config";

// T-15 J6 (ban part) with a real admin and a real student in two browsers (AC22, AC24, S20).
// API calls go to the Supabase project in Mumbai (1-4 s each from a laptop), so screens get 15 s.
// Creates "t15-…" accounts and removes them and their moderation records afterwards.
const expect = baseExpect.configure({ timeout: 15_000 });

const live = !!process.env.DATABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
const PASSWORD = "t15-password-123";

test.describe("admin users (real Supabase project)", () => {
  test.skip(!live, "needs DATABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  test.describe.configure({ mode: "serial" });

  const created: string[] = [];
  const contexts: BrowserContext[] = [];
  let pool: pg.Pool;
  const service = () =>
    createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

  async function account(name: string, role: "STUDENT" | "ADMIN") {
    const email = `t15-${randomUUID().slice(0, 8)}@mailinator.com`;
    const { data, error } = await service().auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, app_metadata: { role } });
    if (error) throw error;
    created.push(data.user.id);
    if (role === "ADMIN") {
      await pool.query("insert into users (id, name, email, role) values ($1, $2, $3, 'ADMIN')", [data.user.id, name, email]);
    } else {
      await pool.query(
        `insert into users (id, name, email, role, batch_id, department_id)
         select $1, $2, $3, 'STUDENT', b.id, p.department_id from batches b join programs p on p.id = b.program_id limit 1`,
        [data.user.id, name, email],
      );
    }
    return { id: data.user.id, email, name };
  }

  async function signIn(browser: Browser, email: string): Promise<Page> {
    const context = await browser.newContext({ viewport: test.info().project.use.viewport ?? undefined });
    contexts.push(context);
    const page = await context.newPage();
    const res = await page.request.post("/api/auth/login", { data: { email, password: PASSWORD } });
    expect(res.status()).toBe(200);
    return page;
  }

  test.beforeAll(async () => {
    pool = new pg.Pool(poolConfigFromUrl(process.env.DATABASE_URL!));
  });

  test.afterAll(async () => {
    for (const c of contexts) await c.close();
    if (created.length) {
      await pool.query("delete from moderation_actions where admin_id = any($1) or target_id = any($2)", [created, created]);
      await pool.query("delete from users where id = any($1)", [created]);
      for (const id of created) await service().auth.admin.deleteUser(id);
    }
    await pool.end();
  });

  test("J6: admin finds a student, bans them (they are locked out), then unbans", async ({ browser }) => {
    test.setTimeout(150_000);
    const run = randomUUID().slice(0, 4);
    const admin = await account(`Admin E2e${run}`, "ADMIN");
    const student = await account(`Faraz E2e${run}`, "STUDENT");
    const pa = await signIn(browser, admin.email);
    const ps = await signIn(browser, student.email);
    const phone = (test.info().project.use.viewport?.width ?? 1280) < 960;

    // The student can't open admin pages (AC24: S25 in the student shell).
    await ps.goto("/admin/users");
    await expect(ps.getByRole("heading", { name: "You don't have access" })).toBeVisible();

    // S20 list → search → open the student.
    await pa.goto("/admin/users");
    await expect(pa.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
    await pa.getByLabel("Search by name or email").fill(student.name);
    await pa.getByRole("button", { name: student.name }).click();
    const panel = pa.getByRole("region", { name: `Details: ${student.name}` });
    await expect(panel.getByText(student.email)).toBeVisible();
    await expect(panel.getByText("No voucher on file.")).toBeVisible();
    if (phone) await expect(pa.getByRole("table")).toBeHidden(); // phone: the detail replaces the list
    const results = await new AxeBuilder({ page: pa }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);

    // Ban with confirmation.
    await panel.getByRole("button", { name: "Ban user" }).click();
    const dialog = pa.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: `Ban ${student.name}?` })).toBeVisible();
    await dialog.getByRole("button", { name: "Ban user" }).click();
    await expect(pa.getByText(`${student.name} is banned`)).toBeVisible();
    await expect(panel.getByText(/^Banned \d+ \w+ \d{4}$/)).toBeVisible();

    // AC22: the student is locked out at once, sent to log in with the suspended message, and can't log back in.
    await ps.goto("/more");
    await expect(ps).toHaveURL(/\/login/);
    await expect(ps.getByText("This account has been suspended.")).toBeVisible();
    await ps.getByLabel("Email").fill(student.email);
    await ps.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await ps.getByRole("button", { name: "Log in" }).click();
    await expect(ps.getByText("This account has been suspended.")).toBeVisible();
    await expect(ps).toHaveURL(/\/login/);

    // Unban: the student can log in again.
    await panel.getByRole("button", { name: "Unban" }).click();
    await expect(pa.getByText(`${student.name} is unbanned`)).toBeVisible();
    await ps.getByRole("button", { name: "Log in" }).click();
    await expect(ps).toHaveURL(/\/home/);
  });
});
