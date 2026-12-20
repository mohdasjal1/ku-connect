import { randomBytes, randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect as baseExpect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { poolConfigFromUrl } from "../../src/server/db-config";

// T-14 S17 Profile with a real student (BR-002): rename, change program once, then locked after a
// reload; saved home and blocked people shown; axe. Creates "t14e-…" users and removes them.
// API calls go to the Supabase project in Mumbai (1–4 s from a laptop), so screens get 15 s.
const expect = baseExpect.configure({ timeout: 15_000 });

const live = !!process.env.DATABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
const SHOTS = process.env.PROFILE_SHOTS; // optional folder for review screenshots

async function axe(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test.describe("profile S17 (real Supabase project)", () => {
  test.skip(!live, "needs DATABASE_URL and SUPABASE_SERVICE_ROLE_KEY");

  let pool: pg.Pool;
  const created: string[] = [];
  const service = () =>
    createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

  async function student(name: string) {
    const email = `t14e-${randomUUID().slice(0, 8)}@example.com`;
    const password = randomBytes(12).toString("base64url");
    const { data, error } = await service().auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role: "STUDENT" } });
    if (error) throw error;
    created.push(data.user.id);
    await pool.query(
      `insert into users (id, name, email, role, batch_id, department_id)
       select $1, $2, $3, 'STUDENT', b.id, p.department_id
       from batches b join programs p on p.id = b.program_id
       where p.code = 'BSCS' and b.intake_year = 2027`,
      [data.user.id, name, email],
    );
    return { id: data.user.id, email, password, name };
  }

  test.beforeAll(() => {
    pool = new pg.Pool(poolConfigFromUrl(process.env.DATABASE_URL!));
  });

  test.afterAll(async () => {
    if (created.length) {
      await pool.query("delete from blocks where blocker_id = any($1) or blocked_id = any($1)", [created]);
      await pool.query("delete from saved_homes where user_id = any($1)", [created]);
      await pool.query("delete from users where id = any($1)", [created]);
      for (const id of created) await service().auth.admin.deleteUser(id);
    }
    await pool.end();
  });

  test("rename, change program once, locked after reload; saved home and blocked list", async ({ page }, info) => {
    test.setTimeout(120_000); // about a dozen API calls to the Mumbai project
    const me = await student(`Hira E2e${randomUUID().slice(0, 4)}`);
    const other = await student(`Faraz E2e${randomUUID().slice(0, 4)}`);
    await pool.query("insert into saved_homes (user_id, lat, lng, label, updated_at) values ($1, 24.92, 67.09, 'Gulshan-e-Iqbal, Block 13', now())", [me.id]);
    await pool.query("insert into blocks (blocker_id, blocked_id) values ($1, $2)", [me.id, other.id]);

    expect((await page.request.post("/api/auth/login", { data: { email: me.email, password: me.password } })).status()).toBe(200);
    await page.goto("/profile");
    await expect(page.getByRole("heading", { level: 1, name: me.name })).toBeVisible();
    await expect(page.getByText("Gulshan-e-Iqbal, Block 13")).toBeVisible();
    await expect(page.getByText(other.name)).toBeVisible();
    await expect(page.getByText(me.email)).toBeVisible();
    await axe(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-01-default.png`, fullPage: true });

    await page.getByRole("button", { name: "Edit name" }).click();
    await page.getByLabel("Name", { exact: true }).fill(`${me.name} Renamed`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-02-editing-name.png`, fullPage: true });
    await page.getByRole("button", { name: "Save name" }).click();
    await expect(page.getByText("Name saved")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: `${me.name} Renamed` })).toBeVisible();

    await page.getByRole("button", { name: "Change once" }).click();
    await page.getByLabel("Department").selectOption({ label: "Computer Science (UBIT)" });
    await page.getByLabel("Program", { exact: true }).selectOption({ label: "BS Computer Science" });
    await page.getByLabel("Intake year").selectOption("2026");
    await page.getByRole("button", { name: "Continue" }).click();
    const dialog = page.getByRole("dialog", { name: "Change your program?" });
    await expect(dialog.getByText("Computer Science · BSCS 2026")).toBeVisible();
    await axe(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-03-change-program.png` });
    await dialog.getByRole("button", { name: "Change program" }).click();
    await expect(page.getByText("Already changed")).toBeVisible();

    await page.reload();
    await expect(page.getByText("You've used your one change. Contact the admin if something is wrong.")).toBeVisible();
    await expect(page.getByText("BS Computer Science · 2026")).toBeVisible();
    await expect(page.getByRole("button", { name: "Change once" })).toHaveCount(0);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-05-program-locked.png`, fullPage: true });

    await page.getByRole("button", { name: "Delete account" }).click();
    await expect(page.getByRole("dialog", { name: "Delete your account?" })).toBeVisible();
    await axe(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-04-delete-account.png` });
    await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await expect(page.getByRole("button", { name: "Delete account" })).toBeFocused(); // focus back on the opener (it scrolls the page)
    const unblocked = page.waitForResponse((r) => r.url().includes(`/api/blocks/${other.id}`) && r.request().method() === "DELETE");
    await page.getByRole("button", { name: `Unblock ${other.name}` }).click();
    expect((await unblocked).status()).toBe(204);
    await expect(page.getByText("You haven't blocked anyone.")).toBeVisible();
  });
});
