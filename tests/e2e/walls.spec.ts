import { randomBytes, randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect as baseExpect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { poolConfigFromUrl } from "../../src/server/db-config";

// T-06 journey J3 with two real students of one batch (AC4–AC9): ask on the batch wall, reply,
// upvote, accept, points, reply to a reply (two levels), search, another department's wall.
// Creates "t06-…" users and removes them and everything they made afterwards.
// API calls go to the Supabase project in Mumbai (1–4 s from a laptop), so screens get 15 s.
const expect = baseExpect.configure({ timeout: 15_000 });

const live = !!process.env.DATABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;

async function axe(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test.describe("walls J3 (real Supabase project)", () => {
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
    const email = `t06-${randomUUID().slice(0, 8)}@example.com`;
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

  async function signIn(browser: Browser, who: { email: string; password: string }): Promise<Page> {
    const context = await browser.newContext({ viewport: test.info().project.use.viewport ?? undefined });
    contexts.push(context);
    const page = await context.newPage();
    const res = await page.request.post("/api/auth/login", { data: { email: who.email, password: who.password } });
    expect(res.status()).toBe(200);
    return page;
  }

  const points = async (id: string) => (await pool.query<{ points: number }>("select points from users where id = $1", [id])).rows[0].points;

  test.beforeAll(async () => {
    pool = new pg.Pool(poolConfigFromUrl(process.env.DATABASE_URL!));
  });

  test.afterAll(async () => {
    for (const c of contexts) await c.close();
    if (created.length) {
      await pool.query("delete from reports where reporter_id = any($1)", [created]);
      await pool.query("delete from votes where user_id = any($1)", [created]);
      await pool.query("update posts set accepted_reply_id = null where author_id = any($1)", [created]);
      await pool.query("delete from replies where post_id in (select id from posts where author_id = any($1))", [created]);
      await pool.query("delete from replies where author_id = any($1)", [created]);
      await pool.query("delete from posts where author_id = any($1)", [created]);
      await pool.query("delete from users where id = any($1)", [created]);
      for (const id of created) await service().auth.admin.deleteUser(id);
    }
    await pool.end();
  });

  test("ask → reply → upvote → accept → points; two levels; search; no access", async ({ browser }) => {
    test.setTimeout(360_000); // many Mumbai round trips; the full e2e run shares them with other specs
    const run = randomUUID().slice(0, 6);
    const a = await student(`Asker E2e${run}`);
    const b = await student(`Helper E2e${run}`);
    const pa = await signIn(browser, a);
    const pb = await signIn(browser, b);
    const title = `Which office handles ID cards ${run}?`;
    const tag = `idcard${run}`;

    // AC5: A asks on the batch wall and sees the post at once.
    await pa.goto("/batch");
    await expect(pa.getByRole("radiogroup", { name: "Sort posts" })).toBeVisible();
    await axe(pa);
    await pa.getByRole("link", { name: "New post" }).locator("visible=true").first().click();
    await expect(pa.getByRole("heading", { level: 1, name: "New post" })).toBeVisible();
    await expect(pa.getByRole("radio", { name: /My batch/ })).toBeChecked();
    await pa.getByRole("button", { name: "Post to My batch" }).click();
    await expect(pa.getByText("Add a title. Every post needs one.")).toBeVisible();
    await axe(pa);
    await pa.getByLabel("Title", { exact: true }).fill(title);
    await pa.getByLabel("Details", { exact: true }).fill("I've paid my fees but have no student card yet. Where do I go?");
    await pa.getByLabel(/Tags/).fill(tag);
    await pa.keyboard.press("Enter");
    await pa.getByRole("switch", { name: /This is a question/ }).check();
    await pa.getByRole("button", { name: "Post to My batch" }).click();
    await expect(pa.getByRole("heading", { level: 1, name: title })).toBeVisible();
    const postId = pa.url().split("/posts/")[1];
    const post = pa.getByRole("article", { name: title });
    await expect(post.getByRole("button", { name: "Upvote" })).toHaveCount(0); // AC7: none on own post
    await axe(pa);

    // B finds it on the wall, upvotes it (AC7) and replies.
    await pb.goto("/batch");
    await pb.getByRole("link", { name: title }).click();
    await expect(pb.getByRole("heading", { level: 1, name: title })).toBeVisible();
    const vote = pb.getByRole("article", { name: title }).getByRole("button", { name: "Upvote" });
    await vote.click();
    await expect(vote).toHaveAttribute("aria-pressed", "true");
    await pb.getByLabel("Your reply").fill("Student Affairs office in the admin block. Bring your fee voucher.");
    await pb.getByRole("button", { name: "Post reply" }).click();
    const bReply = pb.getByRole("article", { name: `Reply by ${b.name}` });
    await expect(bReply).toBeVisible();
    await expect(bReply.getByRole("button", { name: "Accept answer" })).toHaveCount(0); // not the asker

    // A upvotes B's reply and accepts it (AC8): B gets +2 (reply upvote) +10 (accepted); A got +2 from B's upvote.
    await pa.reload();
    const aSeesB = pa.getByRole("article", { name: `Reply by ${b.name}` });
    await aSeesB.getByRole("button", { name: "Upvote" }).click();
    await expect(aSeesB.getByRole("button", { name: "Upvote" })).toHaveAttribute("aria-pressed", "true");
    await aSeesB.getByRole("button", { name: "Accept answer" }).click();
    await expect(aSeesB.getByText("Accepted answer")).toBeVisible();
    await expect(pa.getByText(`Accepted. ${b.name} gets 10 points.`)).toBeVisible();
    await expect.poll(() => points(b.id)).toBe(12);
    expect(await points(a.id)).toBe(2);
    await expect(pa.getByText("Answered")).toBeVisible();

    // AC6: A replies to B's reply; B's "Reply" on that nested reply still answers B's reply (no third level).
    await aSeesB.getByRole("button", { name: "Reply", exact: true }).click();
    await pa.getByRole("textbox", { name: `Reply to ${b.name}` }).fill("Thank you! Are they open on Saturdays?");
    await pa.getByRole("button", { name: `Post reply to ${b.name}` }).click();
    // Wait for the stored reply, not the text: a controlled <textarea> also holds that text while posting.
    await expect(pa.getByRole("textbox", { name: `Reply to ${b.name}` })).toHaveCount(0);
    await expect(pa.getByRole("article", { name: `Reply by ${a.name}` })).toBeVisible();
    await pb.reload();
    const nested = pb.getByRole("article", { name: `Reply by ${a.name}` });
    await expect(nested).toBeVisible();
    await nested.getByRole("button", { name: "Reply", exact: true }).click();
    await pb.getByRole("textbox", { name: `Reply to ${a.name}` }).fill("Monday to Friday, before 1 pm.");
    await pb.getByRole("button", { name: `Post reply to ${a.name}` }).click();
    await expect(pb.getByRole("textbox", { name: `Reply to ${a.name}` })).toHaveCount(0);
    await expect(pb.getByRole("paragraph").filter({ hasText: "Monday to Friday, before 1 pm." })).toBeVisible();
    const depth = await pool.query<{ body: string; parent: string | null }>(
      `select r.body, p.parent_reply_id as parent from replies r left join replies p on p.id = r.parent_reply_id where r.post_id = $1`,
      [postId],
    );
    expect(depth.rows.every((r) => r.parent === null)).toBe(true); // every parent is a top-level reply

    // BR-012: the asker can't delete a post with an accepted answer.
    await pa.reload();
    await pa.getByRole("button", { name: "Post options" }).click();
    await expect(pa.getByRole("menuitem", { name: /Delete/ })).toHaveAttribute("aria-disabled", "true");
    await pa.keyboard.press("Escape");

    // AC9: search by tag finds it; a word nobody used shows the no-results state.
    await pa.goto("/batch");
    await pa.getByLabel("Search titles and tags").fill(tag);
    await expect(pa.getByRole("link", { name: title })).toBeVisible();
    await expect(pa.getByRole("list", { name: "Posts" }).getByRole("listitem")).toHaveCount(1);
    await pa.getByLabel("Search titles and tags").fill(`nothing${run}`);
    await expect(pa.getByRole("heading", { name: `No posts match "nothing${run}"` })).toBeVisible();

    // S10 General wall renders for a student (axe).
    await pa.goto("/walls");
    await expect(pa.getByRole("heading", { level: 1, name: "Walls" })).toBeVisible();
    await expect(pa.getByRole("radiogroup", { name: "Sort posts" })).toBeVisible();
    await axe(pa);

    // AC4: another department's wall URL shows no access and nothing of that wall.
    const other = await pool.query<{ id: string }>(
      `select d.id from departments d where d.id <> (select department_id from users where id = $1) limit 1`,
      [a.id],
    );
    await pa.goto(`/walls/department/${other.rows[0].id}`);
    await expect(pa.getByRole("heading", { name: "You don't have access" })).toBeVisible();
    await expect(pa.getByText("This wall is only for students of that department.")).toBeVisible();
    await expect(pa.getByRole("radiogroup", { name: "Sort posts" })).toHaveCount(0);
  });
});
