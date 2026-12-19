import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect as baseExpect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { poolConfigFromUrl } from "../../src/server/db-config";

// T-16 J6 (remove part) with a real admin and real students in separate browsers (AC23, AC24, S21).
// API calls go to the Supabase project in Mumbai (1-4 s each from a laptop), so screens get 15 s.
// Creates "t16-…" accounts and removes them, their content and moderation records afterwards.
const expect = baseExpect.configure({ timeout: 15_000 });

const live = !!process.env.DATABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
const PASSWORD = "t16-password-123";
const SHOTS = process.env.E2E_SHOTS; // optional folder for review screenshots

test.describe("admin reports (real Supabase project)", () => {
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
    const email = `t16-${randomUUID().slice(0, 8)}@mailinator.com`;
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

  async function post(page: Page, title: string): Promise<string> {
    const res = await page.request.post("/api/posts", { data: { scope: "general", scopeId: null, title, body: `${title}, WhatsApp 0300-555-0142`, tags: [] } });
    expect(res.status()).toBe(201);
    return ((await res.json()) as { id: string }).id;
  }
  async function reply(page: Page, postId: string, body: string): Promise<string> {
    const res = await page.request.post(`/api/posts/${postId}/replies`, { data: { body } });
    expect(res.status()).toBe(201);
    return ((await res.json()) as { id: string }).id;
  }
  async function report(page: Page, targetType: "post" | "reply", targetId: string) {
    expect((await page.request.post("/api/reports", { data: { targetType, targetId } })).status()).toBe(201);
  }

  test.beforeAll(async () => {
    pool = new pg.Pool(poolConfigFromUrl(process.env.DATABASE_URL!));
  });

  test.afterAll(async () => {
    for (const c of contexts) await c.close();
    if (created.length) {
      await pool.query("delete from reports where reporter_id = any($1)", [created]);
      await pool.query("update posts set accepted_reply_id = null where author_id = any($1)", [created]);
      await pool.query("delete from replies where author_id = any($1)", [created]);
      await pool.query("delete from posts where author_id = any($1)", [created]);
      await pool.query("delete from moderation_actions where admin_id = any($1)", [created]);
      await pool.query("delete from users where id = any($1)", [created]);
      for (const id of created) await service().auth.admin.deleteUser(id);
    }
    await pool.end();
  });

  test("J6: admin removes a reported post (gone for everyone) and dismisses a reported reply", async ({ browser }) => {
    test.setTimeout(180_000);
    const run = randomUUID().slice(0, 4);
    const project = test.info().project.name;
    const admin = await account(`Admin E2e${run}`, "ADMIN");
    const author = await account(`Kamran E2e${run}`, "STUDENT");
    const rude = await account(`Faraz E2e${run}`, "STUDENT");
    const reporter = await account(`Hira E2e${run}`, "STUDENT");
    const [pa, pAuthor, pRude, pReporter] = await Promise.all([admin, author, rude, reporter].map((a) => signIn(browser, a.email)));

    const title = `Selling past papers ${run}`;
    const postId = await post(pAuthor, title);
    const replyId = await reply(pRude, postId, `Only idiots take the point bus ${run}`);
    await report(pReporter, "post", postId);
    await report(pRude, "post", postId);
    await report(pReporter, "reply", replyId);

    // AC24: a student gets S25 on the admin page.
    await pReporter.goto("/admin/reports");
    await expect(pReporter.getByRole("heading", { name: "You don't have access" })).toBeVisible();

    // S21 queue: the post card with 2 reports, the reply card with 1.
    await pa.goto("/admin/reports");
    await expect(pa.getByRole("heading", { level: 1, name: "Reports" })).toBeVisible();
    const postCard = pa.getByRole("article").filter({ hasText: title });
    const replyCard = pa.getByRole("article").filter({ hasText: `point bus ${run}` });
    await expect(postCard.getByText("2 reports")).toBeVisible();
    await expect(postCard.getByText(author.name, { exact: true })).toBeVisible();
    await expect(postCard.getByText(/General wall · /)).toBeVisible();
    await expect(replyCard.getByText("1 report")).toBeVisible();
    await expect(pa.getByText(/Reasons given/)).toHaveCount(0); // Q-01
    const results = await new AxeBuilder({ page: pa }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
    if (SHOTS) await pa.screenshot({ path: `${SHOTS}/s21-${project}-queue.png`, fullPage: true });

    // Dismiss the reply: it leaves Open, the reply stays up.
    await replyCard.getByRole("button", { name: "Dismiss" }).click();
    await expect(pa.getByText("Reports dismissed. The reply stays up.")).toBeVisible();
    await expect(replyCard).toHaveCount(0);

    // AC23: remove the post; the card goes and a toast confirms.
    await postCard.getByRole("button", { name: "Remove content" }).click();
    await expect(pa.getByText("Post removed. It's hidden for everyone.")).toBeVisible();
    await expect(postCard).toHaveCount(0);
    if (SHOTS) await pa.screenshot({ path: `${SHOTS}/s21-${project}-removed.png`, fullPage: true });

    // Gone for everyone: the author and another student see "This post was removed"; the wall search finds nothing.
    for (const p of [pAuthor, pReporter]) {
      await p.goto(`/posts/${postId}`);
      await expect(p.getByRole("heading", { name: "This post was removed" })).toBeVisible();
    }
    const wall = await pReporter.request.get(`/api/walls/general/posts?q=${encodeURIComponent(title)}`);
    expect(((await wall.json()) as { items: unknown[] }).items).toEqual([]);

    // Resolved tab shows both outcomes; View author opens S20 on that student.
    await pa.getByRole("radio", { name: "Resolved" }).click();
    await expect(pa.getByRole("article").filter({ hasText: title }).getByText("Removed", { exact: true })).toBeVisible();
    await expect(pa.getByRole("article").filter({ hasText: `point bus ${run}` }).getByText("Dismissed", { exact: true })).toBeVisible();
    if (SHOTS) await pa.screenshot({ path: `${SHOTS}/s21-${project}-resolved.png`, fullPage: true });
    await pa.getByRole("article").filter({ hasText: title }).getByRole("link", { name: /View author/ }).click();
    await expect(pa).toHaveURL(new RegExp(`/admin/users\\?user=${author.id}`));
    await expect(pa.getByRole("region", { name: `Details: ${author.name}` }).getByText(author.email)).toBeVisible();
  });
});
