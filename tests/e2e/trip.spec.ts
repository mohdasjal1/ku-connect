import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Route } from "@playwright/test";

// T-12 S14 Trip planner, J4 (student plans, saves, switches direction, removes) and J5 (visitor plans,
// saving asks to sign up). The trip API, /api/me and the OSM tiles are faked with page.route: no database,
// no sign-in and no tile requests leave the browser. Screenshots of every state go to test-results/t12-screens.

const UBIT = "11111111-1111-4111-8111-111111111111";
const PHARM = "22222222-2222-4222-8222-222222222222";
const GULSHAN = { id: "33333333-3333-4333-8333-333333333333", name: "Gulshan-e-Iqbal" };
const AREAS = [GULSHAN, { id: "44444444-4444-4444-8444-444444444444", name: "Gulistan-e-Jauhar" }, { id: "55555555-5555-4555-8555-555555555555", name: "North Nazimabad" }];
const ME = { id: "me", name: "Hira Khan", role: "STUDENT", department: { id: UBIT, shortName: "UBIT" }, batch: { id: "b", label: "BSCS 2027" } };
const BLANK_PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", "base64");

type P = [number, number];
const leg = (mode: string, from: string, to: string, minutes: number, path: P[], extra: Record<string, unknown> = {}) => ({
  mode,
  from,
  to,
  minutes,
  source: mode === "walk" ? "Estimate: straight-line distance x1.3 at 80 m/min, not surveyed" : mode === "point" ? "KU Transport point list" : "DAR Lab bus network",
  lastChecked: mode === "bus" ? "2024-10" : mode === "point" ? "2025-06" : "2026-12",
  stale: mode === "bus",
  path,
  ...extra,
});
const HOME: P = [24.9215, 67.0937];
const CHOWRANGI: P = [24.9245, 67.0921];
const NIPA: P = [24.9175, 67.0973];
const GATE: P = [24.9387, 67.1209];
const DEPT: P = [24.9446, 67.1146];

const plan = (direction: string) => {
  const toKu = direction === "to_ku";
  // Going home the legs run the other way: reverse their order and swap each leg's from and to.
  const rev = <T extends { from: string; to: string }>(legs: T[]) => (toKu ? legs : [...legs].reverse().map((l) => ({ ...l, from: l.to, to: l.from })));
  const p = (pts: P[]) => (toKu ? pts : [...pts].reverse());
  const option1 = rev([
    leg("walk", "Home", "Gulshan Chowrangi", 6, p([HOME, CHOWRANGI])),
    leg("point", "Gulshan Chowrangi", "Silver Jubilee Gate", 22, p([CHOWRANGI, [24.93, 67.1], GATE]), { routeNumber: "Point 6 or Point 9", pickupWindow: toKu ? "Pickup 7:15-7:45 AM to KU, Mon-Fri" : "Return from 1:30 PM, Mon-Fri", fare: "to be confirmed" }),
    leg("walk", "Silver Jubilee Gate", "Computer Science (UBIT)", 18, p([GATE, DEPT]), { source: "ESTIMATE from the project specification" }),
  ]);
  const option2 = rev([
    leg("walk", "Home", "NIPA Chowrangi", 7, p([HOME, NIPA])),
    leg("bus", "NIPA Chowrangi", "Gulshan Chowrangi", 8, p([NIPA, CHOWRANGI]), { routeNumber: "D-10 or 7-K", fare: "about Rs 50-80" }),
    leg("point", "Gulshan Chowrangi", "Silver Jubilee Gate", 22, p([CHOWRANGI, GATE]), { routeNumber: "Point 1 or Point 2 +5 more", pickupWindow: "Pickup 7:15-7:45 AM to KU, Mon-Fri", fare: "to be confirmed" }),
    leg("walk", "Silver Jubilee Gate", "Computer Science (UBIT)", 18, p([GATE, DEPT]), { source: "ESTIMATE from the project specification" }),
  ]);
  return {
    covered: true,
    hasWalkingData: true,
    options: [
      { rank: 1, label: "Fastest", totalMinutes: 46, fare: { minRs: null, maxRs: null, note: "point fare to be confirmed" }, changes: 0, legs: option1, path: [] },
      { rank: 2, label: "Alternative", totalMinutes: 60, fare: { minRs: 50, maxRs: 80, note: "about Rs 50-80 + point fare to be confirmed" }, changes: 1, legs: option2, path: [] },
    ],
  };
};
const NOT_COVERED = {
  covered: false,
  hasWalkingData: true,
  options: [],
  notice: "We don't cover this area yet",
  gateWalk: leg("walk", "Silver Jubilee Gate", "Computer Science (UBIT)", 18, [GATE, DEPT], { source: "ESTIMATE from the project specification" }),
};

type Fake = { student: boolean; planDelayMs?: number; notCovered?: boolean };
type Call = { url: string; method: string; body: unknown };

async function fake(page: Page, opts: Fake): Promise<Call[]> {
  // Screenshots: no zoom animation, so a picture is never taken mid-zoom (the map honours reduced motion).
  await page.emulateMedia({ reducedMotion: "reduce" });
  const calls: Call[] = [];
  let saved: unknown = { home: null, departmentId: null };
  // Tiles are faked unless E2E_REAL_TILES=1 (a local look at the real map; CI never fetches OSM tiles).
  if (!REAL_TILES) await page.route("https://tile.openstreetmap.org/**", (r) => r.fulfill({ status: 200, contentType: "image/png", body: BLANK_PNG }));
  await page.route("**/api/**", async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    const body = req.postData() ? JSON.parse(req.postData()!) : undefined;
    calls.push({ url: url.pathname + url.search, method: req.method(), body });
    const json = (b: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(b) });
    switch (url.pathname) {
      case "/api/me":
        return opts.student ? json(ME) : json({ error: { code: "UNAUTHENTICATED", message: "Log in to continue." } }, 401);
      case "/api/conversations/unread-count":
        return json({ pendingRequests: 0 });
      case "/api/trip/destinations":
        return json({ items: [{ departmentId: UBIT, name: "Computer Science (UBIT)", hasWalkingData: true }, { departmentId: PHARM, name: "Pharmacy", hasWalkingData: false }] });
      case "/api/trip/areas": {
        const q = url.searchParams.get("q")?.toLowerCase();
        return json({ items: q ? AREAS.filter((a) => a.name.toLowerCase().includes(q)) : AREAS });
      }
      case "/api/trip/plan":
        if (opts.planDelayMs) await new Promise((r) => setTimeout(r, opts.planDelayMs));
        return json(opts.notCovered ? NOT_COVERED : plan(body.direction));
      case "/api/trip/saved":
        if (!opts.student) return json({ error: { code: "UNAUTHENTICATED", message: "Log in to continue." } }, 401);
        if (req.method() === "PUT") {
          saved = { home: { lat: body.lat, lng: body.lng, label: body.label ?? null }, departmentId: body.departmentId ?? null };
          return json(saved);
        }
        if (req.method() === "DELETE") {
          saved = { home: null, departmentId: null };
          return route.fulfill({ status: 204 });
        }
        return json(saved);
      default:
        return json({ error: { code: "NOT_FOUND", message: "Not faked" } }, 404);
    }
  });
  return calls;
}

async function noSeriousAxe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

const REAL_TILES = process.env.E2E_REAL_TILES === "1";

async function shot(page: Page, name: string, project: string) {
  if (REAL_TILES && (await page.locator(".leaflet-tile").count())) {
    await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>(".leaflet-tile")].every((i) => i.complete), null, { timeout: 15_000 });
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `test-results/t12-screens/${project}--${name}${REAL_TILES ? "--real-map" : ""}.png`, fullPage: true });
}

async function pickGulshan(page: Page) {
  await page.getByRole("combobox", { name: "From" }).fill("gul");
  await page.getByRole("option", { name: "Gulshan-e-Iqbal" }).click();
}

const routeLines = (page: Page) => page.locator("path.kc-route-line");

test("J5 visitor: public header, plans a trip, saving asks to sign up (AC21)", async ({ page }, info) => {
  const calls = await fake(page, { student: false });
  await page.goto("/trip");
  await expect(page.getByRole("heading", { level: 1, name: "Trip planner" })).toBeVisible();
  // Q-06c: public header, no app tab bar or sidebar.
  await expect(page.getByRole("link", { name: "Sign up" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
  await expect(page.locator(".kc-app-tabs")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Where are you coming from?" })).toBeVisible();
  await shot(page, "07-before-input-visitor", info.project.name);

  await page.getByRole("combobox", { name: "To" }).selectOption({ label: "Computer Science (UBIT)" });
  await pickGulshan(page);
  await expect(page.getByRole("article", { name: "Option 1 · Fastest · No changes" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Want to keep this trip?" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign up to save" })).toHaveAttribute("href", "/signup");
  await expect(page.getByRole("button", { name: "Save as my trip" })).toHaveCount(0);
  await expect(routeLines(page)).toHaveCount(3);
  await shot(page, "04-visitor", info.project.name);
  await noSeriousAxe(page);
  expect(calls.some((c) => c.url.startsWith("/api/trip/saved"))).toBe(false);
});

test("J4 student: plans, picks another option, saves, switches to KU to home, removes (AC18, AC19)", async ({ page }, info) => {
  const calls = await fake(page, { student: true });
  await page.goto("/trip");
  await expect(page.getByRole("combobox", { name: "To" })).toHaveValue(UBIT);
  await pickGulshan(page);

  const first = page.getByRole("article", { name: "Option 1 · Fastest · No changes" });
  await expect(first).toBeVisible();
  await expect(first.getByText("46 min", { exact: true })).toBeVisible();
  await expect(first.getByText("point fare to be confirmed")).toBeVisible();
  await expect(first.getByText("KU Transport point list · checked June 2025")).toBeVisible();

  // Map: one red line per leg, walks dashed, rides solid, in the route colour (not the error brick).
  await expect(routeLines(page)).toHaveCount(3);
  const dashes = await routeLines(page).evaluateAll((els) => els.map((e) => e.getAttribute("stroke-dasharray") ?? ""));
  expect(dashes.map((d) => d !== "")).toEqual([true, false, true]);
  expect(await routeLines(page).first().evaluate((e) => getComputedStyle(e).stroke)).toBe("rgb(208, 32, 26)");
  await expect(page.locator(".leaflet-control-attribution")).toContainText("OpenStreetMap");
  await expect(page.locator(".kc-map-start, .kc-map-stop, .kc-map-end")).toHaveCount(4);
  await shot(page, "01-home-to-ku", info.project.name);
  await noSeriousAxe(page);

  // Option 2: legs shown, stale bus flagged, map redrawn with 4 legs.
  await page.getByRole("button", { name: "Show legs for option 2" }).click();
  const second = page.getByRole("article", { name: "Option 2 · 1 change" });
  await expect(second.getByText("may have changed")).toBeVisible();
  await expect(routeLines(page)).toHaveCount(4);

  await page.getByRole("button", { name: "Save as my trip" }).click();
  await expect(page.getByText("Saved. It shows on Home. Your home area stays private.")).toBeVisible();
  const put = calls.find((c) => c.method === "PUT")!;
  expect(put.body).toEqual({ lat: HOME[0], lng: HOME[1], label: "Gulshan-e-Iqbal", departmentId: UBIT });
  await shot(page, "03-saved", info.project.name);

  await page.getByRole("radio", { name: "KU to home" }).click();
  await expect(page.getByText("Return from 1:30 PM, Mon-Fri").first()).toBeVisible();
  expect(calls.filter((c) => c.url === "/api/trip/plan").at(-1)!.body).toMatchObject({ direction: "to_home" });
  await expect(page.getByText("Saved. It shows on Home. Your home area stays private.")).toBeVisible();
  await shot(page, "02-ku-to-home", info.project.name);

  await page.getByRole("button", { name: "Remove saved trip" }).click();
  await expect(page.getByText("Saved trip removed.")).toBeVisible();
  expect(calls.some((c) => c.method === "DELETE")).toBe(true);
  await expect(page.getByRole("button", { name: "Save as my trip" })).toBeVisible();
});

test("drop a pin outside the seeded areas: not covered, with the gate walk (AC20)", async ({ page }, info) => {
  const calls = await fake(page, { student: true, notCovered: true });
  await page.goto("/trip");
  await expect(page.getByRole("combobox", { name: "To" })).toHaveValue(UBIT);
  await page.getByRole("button", { name: "Drop a pin" }).click();
  await expect(page.getByText("Tap the map to set your start.")).toBeVisible();
  const map = page.locator(".leaflet-container");
  await map.scrollIntoViewIfNeeded();
  await map.click({ position: { x: 60, y: 60 } });
  await expect(page.getByRole("heading", { name: "We don't cover this area yet" })).toBeVisible();
  await expect(page.getByText(/Phase 1 covers Gulshan-e-Iqbal, Gulistan-e-Jauhar and North Nazimabad/)).toBeVisible();
  await expect(page.getByText("Silver Jubilee Gate to Computer Science (UBIT)")).toBeVisible();
  await expect(routeLines(page)).toHaveCount(1);
  const body = calls.find((c) => c.url === "/api/trip/plan")!.body as { from: { lat: number; lng: number } };
  expect(typeof body.from.lat).toBe("number");
  await shot(page, "05-area-not-covered", info.project.name);
  await noSeriousAxe(page);
});

test("loading and before-input states (student)", async ({ page }, info) => {
  await fake(page, { student: true, planDelayMs: 1500 });
  await page.goto("/trip");
  await expect(page.getByRole("heading", { name: "Where are you coming from?" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "To" })).toHaveValue(UBIT);
  await shot(page, "07-before-input", info.project.name);
  await noSeriousAxe(page);
  await pickGulshan(page);
  await expect(page.getByRole("status", { name: "Planning your trip" })).toBeVisible();
  await shot(page, "06-loading", info.project.name);
  await expect(page.getByRole("article", { name: /Option 1/ })).toBeVisible();
});

test("typed area not recognised asks for a pin (Q-06f)", async ({ page }) => {
  await fake(page, { student: true });
  await page.goto("/trip");
  const from = page.getByRole("combobox", { name: "From" });
  await from.fill("Korangi");
  await page.waitForResponse((r) => r.url().includes("/api/trip/areas?q=Korangi"));
  await from.press("Enter");
  await expect(page.getByText("Area not recognized, drop a pin")).toBeVisible();
});
