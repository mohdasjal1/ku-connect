import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { RouteMap, routePoints } from "./RouteMap";

describe("RouteMap (mini trip map)", () => {
  test("stops are spaced by minutes, start at home and end at KU", () => {
    const pts = routePoints([10, 30]);
    expect(pts).toHaveLength(3);
    expect(pts[0]).toEqual({ x: 30, y: 100 });
    expect(pts[2]).toEqual({ x: 290, y: 34 });
    expect(pts[1].x).toBeCloseTo(30 + 260 * 0.25);
  });

  test("one segment per leg, change dots between legs, described for screen readers", () => {
    const { container } = render(
      <RouteMap
        trip={{
          fromLabel: "Gulshan Block 13",
          toLabel: "UBIT",
          totalMinutes: 64,
          fareRs: 100,
          legs: [
            { mode: "chingchi", label: "Blk 13", minutes: 10 },
            { mode: "bus", label: "W-11", minutes: 14 },
            { mode: "point", label: "Point 9", minutes: 22 },
            { mode: "walk", label: "Walk", minutes: 18 },
          ],
        }}
      />,
    );
    expect(screen.getByRole("img", { name: "Route map: Gulshan Block 13 to UBIT by chingchi Blk 13, then bus W-11, then point Point 9, then walk." })).toBeTruthy();
    expect(container.querySelectorAll("path[stroke-linecap='round'][stroke^='var(--']")).toHaveLength(4 + 1);
    expect(container.querySelectorAll("path[stroke-dasharray]")).toHaveLength(1);
    expect(container.querySelectorAll("circle[r='4.5']")).toHaveLength(3);
  });
});
