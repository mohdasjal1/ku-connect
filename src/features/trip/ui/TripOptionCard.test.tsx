import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import type { Leg, TripOption } from "../types";
import { RouteLeg } from "./RouteLeg";
import { TripOptionCard } from "./TripOptionCard";

// T-12 step 2: RouteLeg shows the source line always and "may have changed" only when stale (BR-017, AC19).
const leg = (l: Partial<Leg>): Leg => ({ mode: "walk", from: "A", to: "B", minutes: 5, source: "Team survey", lastChecked: "2026-12", stale: false, ...l });

describe("RouteLeg", () => {
  test("fresh leg: source and month, no warning", () => {
    render(<ul><RouteLeg leg={leg({ mode: "point", routeNumber: "Point 9", from: "NIPA", to: "Silver Jubilee Gate", source: "KU point list", lastChecked: "2025-06", minutes: 22 })} /></ul>);
    expect(screen.getByText("KU point list · checked June 2025")).toBeTruthy();
    expect(screen.queryByText("may have changed")).toBeNull();
    expect(screen.getByText("Point 9, NIPA to Silver Jubilee Gate")).toBeTruthy();
    expect(screen.getByText("22 min")).toBeTruthy();
  });

  test("stale leg: source and 'may have changed'", () => {
    render(<ul><RouteLeg leg={leg({ mode: "bus", routeNumber: "W-11", to: "NIPA Chowrangi", source: "DAR Lab bus dataset", lastChecked: "2024-10", stale: true })} /></ul>);
    expect(screen.getByText(/DAR Lab bus dataset · checked Oct 2024/)).toBeTruthy();
    expect(screen.getByText("may have changed")).toBeTruthy();
  });

  test("a leg note is shown (direction assumed, long walk)", () => {
    render(<ul><RouteLeg leg={leg({ mode: "bus", routeNumber: "45-A", note: "Direction assumed, not verified (Q-37)" })} /></ul>);
    expect(screen.getByText("Direction assumed, not verified (Q-37)")).toBeTruthy();
  });
});

const option = (o: Partial<TripOption> = {}): TripOption => ({
  rank: 1,
  label: "Fastest",
  totalMinutes: 64,
  fare: { minRs: 100, maxRs: 100, note: "about Rs 100 + point fare to be confirmed" },
  changes: 2,
  legs: [leg({ mode: "bus", routeNumber: "W-11", to: "NIPA" }), leg({ mode: "walk", from: "Gate", to: "UBIT", minutes: 18 })],
  path: [],
  ...o,
});

describe("TripOptionCard", () => {
  test("selected: heading, total, fare, every leg (AC18)", () => {
    render(<TripOptionCard option={option()} selected onSelect={() => {}} />);
    const card = screen.getByRole("article", { name: "Option 1 · Fastest · 2 changes" });
    expect(within(card).getByText("64 min")).toBeTruthy();
    expect(within(card).getByText("about Rs 100 + point fare to be confirmed")).toBeTruthy();
    expect(within(card).getAllByRole("listitem")).toHaveLength(2);
    expect(within(card).getByText("Shown on the map")).toBeTruthy();
    expect(within(card).queryByRole("button", { name: /Show legs/ })).toBeNull();
  });

  test("not selected: legs hidden behind 'Show legs', which selects it", () => {
    const onSelect = vi.fn();
    render(<TripOptionCard option={option({ rank: 2, label: "Alternative", changes: 1 })} selected={false} onSelect={onSelect} />);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    const btn = screen.getByRole("button", { name: "Show legs for option 2" });
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(btn);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  test("no rupee price: the note only, never Rs 0", () => {
    render(<TripOptionCard option={option({ fare: { minRs: null, maxRs: null, note: "point fare to be confirmed" } })} selected onSelect={() => {}} />);
    expect(screen.getByText("point fare to be confirmed")).toBeTruthy();
    expect(screen.queryByText(/Rs 0/)).toBeNull();
  });
});
