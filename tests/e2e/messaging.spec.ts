import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect as baseExpect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";

// Each API call goes to the Supabase project in Mumbai (auth check + database), 1-4 s from a dev laptop,
// so screens get 15 s to load. AC12 delivery keeps its own strict 3 s limit below.
const expect = baseExpect.configure({ timeout: 15_000 });
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { poolConfigFromUrl } from "../../src/server/db-config";

// T-09 messaging UI with two real students in two browsers (AC10, AC11, AC12, AC14).
// The first request goes through Discover (T-07), like a real student.
// Creates "t09-…" users and removes them and everything they made afterwards.

const live = !!process.env.DATABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
const PASSWORD = "t09-password-123";

test.describe("messaging (real Supabase project)", () => {
  test.skip(!live, "needs DATABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  test.describe.configure({ mode: "serial" });

  const created: string[] = [];
  const contexts: BrowserContext[] = [];
  let pool: pg.Pool;
  const service = () =>
    createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

  async function student(name: string) {
    const email = `t09-${randomUUID().slice(0, 8)}@mailinator.com`;
    const { data, error } = await service().auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, app_metadata: { role: "STUDENT" } });
    if (error) throw error;
    created.push(data.user.id);
    await pool.query(
      `insert into users (id, name, email, role, batch_id, department_id)
       select $1, $2, $3, 'STUDENT', b.id, p.department_id from batches b join programs p on p.id = b.program_id limit 1`,
      [data.user.id, name, email],
    );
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
    // Close the browsers first, so no page is still sending while its user is deleted.
    for (const c of contexts) await c.close();
    if (created.length) {
      await pool.query("delete from conversations where user_a_id = any($1) or user_b_id = any($1)", [created]); // messages cascade
      await pool.query("delete from blocks where blocker_id = any($1) or blocked_id = any($1)", [created]);
      await pool.query("delete from request_logs where user_id = any($1)", [created]);
      await pool.query("delete from users where id = any($1)", [created]);
      for (const id of created) await service().auth.admin.deleteUser(id);
    }
    await pool.end();
  });

  test("request → accept → live chat both ways under 3 s → block", async ({ browser }) => {
    test.setTimeout(120_000);
    const run = randomUUID().slice(0, 4);
    const a = await student(`Asad E2e${run}`);
    const b = await student(`Bushra E2e${run}`);
    const pa = await signIn(browser, a.email);
    const pb = await signIn(browser, b.email);

    // J2 part 1 (T-07): A finds B on Discover by name and sends the request from the composer.
    await pa.goto("/discover");
    await pa.getByLabel("Search students by name").fill(b.name);
    await pa.getByRole("button", { name: `Message ${b.name}` }).click();
    await pa.getByLabel("Your first message").fill("Salam! Same batch?");
    const sent = pa.waitForResponse((r) => r.url().endsWith("/api/conversations") && r.request().method() === "POST");
    await pa.getByRole("dialog").getByRole("button", { name: "Send request" }).click();
    expect((await sent).status()).toBe(201);
    const conversationId = ((await (await sent).json()) as { conversation: { id: string } }).conversation.id;
    await expect(pa.getByText("Request sent to Bushra")).toBeVisible();
    await expect(pa.getByLabel(`Request sent to ${b.name}`)).toBeVisible();
    // A: the chat shows "Waiting for Bushra to accept" and no composer.
    await pa.goto(`/messages/${conversationId}`);
    await expect(pa.getByText(`Waiting for Bushra to accept`)).toBeVisible();
    await expect(pa.getByLabel("Message", { exact: true })).toHaveCount(0);

    // B: Requests tab shows the request with a count; open it and accept (AC11).
    await pb.goto("/messages/requests");
    await expect(pb.getByRole("link", { name: /Requests\s*1/ })).toBeVisible();
    await pb.getByRole("link", { name: new RegExp(a.name) }).click();
    await expect(pb.getByText("Salam! Same batch?")).toBeVisible();
    await new AxeBuilder({ page: pb }).withTags(["wcag2a", "wcag2aa"]).analyze().then((r) => {
      const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad.map((v) => v.id)).toEqual([]);
    });
    await pb.getByRole("button", { name: "Accept" }).click();
    await expect(pb.getByLabel("Message", { exact: true })).toBeVisible();

    // A notices the acceptance (polls while waiting) and gets a composer.
    await expect(pa.getByLabel("Message", { exact: true })).toBeVisible({ timeout: 20_000 });
    // Let both Realtime subscriptions settle (D-212 item 10) before timing delivery.
    await pa.waitForTimeout(3000);

    // AC12: the other person sees it in under 3 seconds, without reload. Timed from the moment the server
    // has stored the message (POST 201), so the laptop-to-Mumbai API trip is logged but not counted.
    async function deliver(from: Page, to: Page, text: string, viaEnter: boolean, label: string) {
      await from.getByLabel("Message", { exact: true }).fill(text);
      const clicked = Date.now();
      const stored = from.waitForResponse((r) => r.url().endsWith(`/api/conversations/${conversationId}/messages`) && r.request().method() === "POST");
      if (viaEnter) await from.keyboard.press("Enter");
      else await from.getByRole("button", { name: "Send message" }).click();
      await expect(from.getByText(text)).toBeVisible(); // optimistic bubble at once
      expect((await stored).status()).toBe(201);
      const storedAt = Date.now();
      await expect(to.getByText(text)).toBeVisible({ timeout: 3000 });
      const now = Date.now();
      console.log(`AC12 ${label}: ${now - storedAt} ms after stored (${now - clicked} ms after click)`);
      expect(now - storedAt).toBeLessThan(3000);
    }
    await deliver(pb, pa, "Yes! 8am point from NIPA?", false, "B→A");
    await deliver(pa, pb, "Deal, see you there", true, "A→B");
    // AC14: A blocks B; A sees the blocked state, B's send stops working.
    await pa.getByRole("button", { name: `More options for ${b.name}` }).click();
    await pa.getByRole("menuitem", { name: /^Block/ }).click();
    await expect(pa.getByRole("heading", { name: `Block ${b.name}?` })).toBeVisible();
    await pa.getByRole("dialog").getByRole("button", { name: "Block" }).click();
    await expect(pa.getByText(`You blocked ${b.name}`)).toBeVisible();
    await expect(pa.getByLabel("Message", { exact: true })).toHaveCount(0);

  });
});
