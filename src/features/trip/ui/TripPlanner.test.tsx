import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { SessionProvider, type SessionState } from "@/features/shell/session";
import type { Leg, PlanResult, TripOption } from "../types";
import type { RouteLayers } from "./map-layers";

// T-12: S14 states (before input, loading, results, not covered, notices, error, saved, visitor) with the
// API faked and the map replaced by a stand-in that shows what would be drawn.
vi.mock("./TripMapLazy", () => ({
  TripMapLazy: ({ layers, pinMode, onPin, label }: { layers: RouteLayers | null; pinMode: boolean; onPin: (p: { lat: number; lng: number }) => void; label?: string }) => (
    <div data-testid="map" data-pin={String(pinMode)} data-lines={layers?.lines.map((l) => (l.dashed ? "dashed" : "solid")).join(",") ?? ""} aria-label={label}>
      <button type="button" onClick={() => onPin({ lat: 24.92, lng: 67.09 })}>
        fake map click
      </button>
    </div>
  ),
}));

const { TripPlanner } = await import("./TripPlanner");

const UBIT = "d-ubit";
const PHARM = "d-pharm";
const GULSHAN = { id: "a-gul", name: "Gulshan-e-Iqbal" };
const ME = { id: "me", name: "Hira Khan", role: "STUDENT" as const, department: { id: UBIT, shortName: "UBIT" }, batch: null };

const leg = (l: Partial<Leg>): Leg => ({ mode: "walk", from: "A", to: "B", minutes: 5, source: "Team survey", lastChecked: "2026-12", stale: false, path: [[24.9, 67], [24.91, 67]], ...l });
const opt = (rank: number, minutes: number): TripOption => ({
  rank,
  label: rank === 1 ? "Fastest" : "Alternative",
  totalMinutes: minutes,
  fare: { minRs: null, maxRs: null, note: "point fare to be confirmed" },
  changes: 0,
  legs: [
    leg({ from: "Home", to: "Gulshan Chowrangi", path: [[24.92, 67.09], [24.924, 67.092]] }),
    leg({ mode: "point", routeNumber: `Point ${rank + 5}`, from: "Gulshan Chowrangi", to: "Silver Jubilee Gate", source: "KU point list", lastChecked: "2025-06", path: [[24.924, 67.092], [24.94, 67.12]] }),
    leg({ from: "Silver Jubilee Gate", to: "UBIT", minutes: 18, path: [[24.94, 67.12], [24.945, 67.12]] }),
  ],
  path: [],
});
const RESULT: PlanResult = { covered: true, hasWalkingData: true, options: [opt(1, 34), opt(2, 40)] };
const NOT_COVERED: PlanResult = {
  covered: false,
  hasWalkingData: true,
  options: [],
  notice: "We don't cover this area yet",
  gateWalk: leg({ from: "Silver Jubilee Gate", to: "UBIT", minutes: 18, source: "Team-measured" }),
};

type Routes = { plan?: () => Response | Promise<Response>; saved?: unknown };
let calls: { url: string; method: string; body: unknown }[] = [];

function stub(routes: Routes = {}) {
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const method = init.method ?? "GET";
      calls.push({ url, method, body: init.body ? JSON.parse(String(init.body)) : undefined });
      const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
      if (url.startsWith("/api/trip/destinations"))
        return json({ items: [{ departmentId: PHARM, name: "Pharmacy", hasWalkingData: false }, { departmentId: UBIT, name: "Computer Science (UBIT)", hasWalkingData: true }] });
      if (url.startsWith("/api/trip/areas")) {
        const q = new URL(url, "http://x").searchParams.get("q");
        const all = [GULSHAN, { id: "a-jau", name: "Gulistan-e-Jauhar" }, { id: "a-naz", name: "North Nazimabad" }];
        return json({ items: q ? all.filter((a) => a.name.toLowerCase().includes(q.toLowerCase())) : all });
      }
      if (url === "/api/trip/plan") return routes.plan ? routes.plan() : json(RESULT);
      if (url === "/api/trip/saved") {
        if (method === "GET") return json(routes.saved ?? { home: null, departmentId: null });
        if (method === "PUT") return json({ home: { lat: 24.92, lng: 67.09, label: "Gulshan-e-Iqbal" }, departmentId: UBIT });
        if (method === "DELETE") return new Response(null, { status: 204 });
      }
      if (url.includes("unread-count")) return json({ pendingRequests: 0 });
      return json({ error: { code: "NOT_FOUND", message: "no" } }, 404);
    }),
  );
}

const student: SessionState = { status: "signed-in", me: ME };
const visitor: SessionState = { status: "visitor", me: null };
const ui = (session: SessionState = student) => (
  <SessionProvider initial={session}>
    <TripPlanner />
  </SessionProvider>
);

async function pickGulshan() {
  const input = screen.getByRole("combobox", { name: "From" });
  fireEvent.change(input, { target: { value: "gul" } });
  fireEvent.click(await screen.findByRole("option", { name: "Gulshan-e-Iqbal" }));
}

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("TripPlanner (S14)", () => {
  test("before input: the prompt, no map; department defaults to the student's own", async () => {
    stub();
    render(ui());
    expect(screen.getByRole("heading", { level: 1, name: "Trip planner" })).toBeTruthy();
    expect(screen.getByText("Door to department: chingchi, bus, KU point and the walk from the gate.")).toBeTruthy();
    expect(await screen.findByRole("heading", { name: "Where are you coming from?" })).toBeTruthy();
    await waitFor(() => expect((screen.getByRole("combobox", { name: "To" }) as HTMLSelectElement).value).toBe(UBIT));
    expect(screen.queryByTestId("map")).toBeNull();
  });

  test("pick an area: plans, shows options, the first is selected and drawn (AC18)", async () => {
    stub();
    render(ui());
    await waitFor(() => expect((screen.getByRole("combobox", { name: "To" }) as HTMLSelectElement).value).toBe(UBIT));
    await pickGulshan();
    expect(await screen.findByRole("article", { name: "Option 1 · Fastest · No changes" })).toBeTruthy();
    expect(calls.find((c) => c.url === "/api/trip/plan")!.body).toEqual({ from: { areaId: "a-gul" }, departmentId: UBIT, direction: "to_ku" });
    expect(screen.getByTestId("map").getAttribute("data-lines")).toBe("dashed,solid,dashed");
    expect(screen.getByText(/Times and fares are estimates/)).toBeTruthy();
  });

  test("map card: names the option shown and explains the lines (legend)", async () => {
    stub();
    render(ui());
    await pickGulshan();
    await screen.findByRole("article", { name: /Option 1/ });
    const panel = screen.getByRole("region", { name: "Route map" });
    expect(within(panel).getByText("Option 1 · 34 min")).toBeTruthy();
    const legend = within(panel).getByRole("list", { name: "Map key" });
    expect(within(legend).getByText("Bus, point or chingchi")).toBeTruthy();
    expect(within(legend).getByText("Walk")).toBeTruthy();
    expect(within(legend).getByText("Start")).toBeTruthy();
    expect(within(legend).getByText("Destination")).toBeTruthy();
  });

  test("Show legs on option 2 selects it and redraws the map", async () => {
    stub();
    render(ui());
    await pickGulshan();
    await screen.findByRole("article", { name: /Option 1/ });
    fireEvent.click(screen.getByRole("button", { name: "Show legs for option 2" }));
    const second = screen.getByRole("article", { name: "Option 2 · No changes" });
    expect(within(second).getByText("Point 7, Gulshan Chowrangi to Silver Jubilee Gate")).toBeTruthy();
    expect(screen.getByTestId("map").getAttribute("aria-label")).toBe("Map of option 2");
  });

  test("switching direction plans again", async () => {
    stub();
    render(ui());
    await pickGulshan();
    await screen.findByRole("article", { name: /Option 1/ });
    fireEvent.click(screen.getByRole("radio", { name: "KU to home" }));
    await waitFor(() => expect(calls.filter((c) => c.url === "/api/trip/plan").at(-1)!.body).toMatchObject({ direction: "to_home" }));
  });

  test("loading: skeleton cards while planning", async () => {
    let release!: () => void;
    stub({ plan: () => new Promise((r) => (release = () => r(new Response(JSON.stringify(RESULT), { status: 200 })))) });
    render(ui());
    await pickGulshan();
    expect(await screen.findByRole("status", { name: "Planning your trip" })).toBeTruthy();
    release();
    await screen.findByRole("article", { name: /Option 1/ });
  });

  test("not covered: the message, the Phase 1 areas and the gate walk (AC20)", async () => {
    stub({ plan: () => new Response(JSON.stringify(NOT_COVERED), { status: 200 }) });
    render(ui());
    fireEvent.click(await screen.findByRole("button", { name: "Drop a pin" }));
    fireEvent.click(screen.getByRole("button", { name: "fake map click" }));
    expect(await screen.findByRole("heading", { name: "We don't cover this area yet" })).toBeTruthy();
    expect(screen.getByText(/Phase 1 covers Gulshan-e-Iqbal, Gulistan-e-Jauhar and North Nazimabad/)).toBeTruthy();
    expect(screen.getByText("Silver Jubilee Gate to UBIT")).toBeTruthy();
    expect(screen.getByText("Team-measured · checked Dec 2026")).toBeTruthy();
    expect(calls.find((c) => c.url === "/api/trip/plan")!.body).toMatchObject({ from: { lat: 24.92, lng: 67.09 } });
  });

  test("typed area not recognised: ask for a pin (Q-06f)", async () => {
    stub();
    render(ui());
    const input = screen.getByRole("combobox", { name: "From" });
    fireEvent.change(input, { target: { value: "Korangi" } });
    await waitFor(() => expect(calls.some((c) => c.url.includes("q=Korangi"))).toBe(true));
    fireEvent.keyDown(input, { key: "Enter" });
    expect(await screen.findByText("Area not recognized, drop a pin")).toBeTruthy();
  });

  test("engine notices are shown (walking data, long walk)", async () => {
    stub({ plan: () => new Response(JSON.stringify({ ...RESULT, hasWalkingData: false, notice: "Walking directions coming soon" }), { status: 200 }) });
    render(ui());
    await pickGulshan();
    expect(await screen.findByText("Walking directions coming soon")).toBeTruthy();
  });

  test("server error: a notice with Try again", async () => {
    let fail = true;
    stub({ plan: () => (fail ? new Response(JSON.stringify({ error: { code: "SERVER_ERROR", message: "Something went wrong on our side. Please try again." } }), { status: 500 }) : new Response(JSON.stringify(RESULT))) });
    render(ui());
    await pickGulshan();
    expect(await screen.findByRole("alert")).toBeTruthy();
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("article", { name: /Option 1/ })).toBeTruthy();
  });

  test("student saves, then removes, the trip (one private home, BR-018)", async () => {
    stub();
    render(ui());
    await pickGulshan();
    fireEvent.click(await screen.findByRole("button", { name: "Save as my trip" }));
    expect(await screen.findByText("Saved. It shows on Home. Your home area stays private.")).toBeTruthy();
    expect(calls.find((c) => c.method === "PUT")!.body).toEqual({ lat: 24.92, lng: 67.09, label: "Gulshan-e-Iqbal", departmentId: UBIT });
    fireEvent.click(screen.getByRole("button", { name: "Remove saved trip" }));
    expect(await screen.findByText("Saved trip removed.")).toBeTruthy();
    expect(calls.some((c) => c.method === "DELETE")).toBe(true);
    expect(screen.getByRole("button", { name: "Save as my trip" })).toBeTruthy();
  });

  test("student with a saved trip: opens on it, already planned", async () => {
    stub({ saved: { home: { lat: 24.92, lng: 67.09, label: "Gulshan-e-Iqbal" }, departmentId: UBIT } });
    render(ui());
    expect(await screen.findByRole("article", { name: /Option 1/ })).toBeTruthy();
    expect((screen.getByRole("combobox", { name: "From" }) as HTMLInputElement).value).toBe("Gulshan-e-Iqbal");
    expect(screen.getByRole("button", { name: "Remove saved trip" })).toBeTruthy();
  });

  test("visitor: can plan; saving asks to sign up, never calls the saved API (AC21)", async () => {
    stub();
    render(ui(visitor));
    expect((screen.getByRole("combobox", { name: "To" }) as HTMLSelectElement).value).toBe("");
    fireEvent.change(await screen.findByRole("combobox", { name: "To" }), { target: { value: PHARM } });
    await pickGulshan();
    await screen.findByRole("article", { name: /Option 1/ });
    expect(screen.getByRole("heading", { name: "Want to keep this trip?" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sign up to save" }).getAttribute("href")).toBe("/signup");
    expect(screen.queryByRole("button", { name: "Save as my trip" })).toBeNull();
    expect(calls.some((c) => c.url === "/api/trip/saved")).toBe(false);
  });
});
