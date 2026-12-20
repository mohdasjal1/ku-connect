import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test, vi } from "vitest";
import type { RouteLayers } from "./map-layers";

// T-12: the map with Leaflet faked (jsdom has no layout). Checks what is drawn, not how Leaflet paints it.
const map = { fitBounds: vi.fn(), setView: vi.fn() };
let clickHandler: ((e: { latlng: { lat: number; lng: number } }) => void) | undefined;

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children, ...p }: { children: ReactNode; "aria-label"?: string }) => (
    <div data-testid="map" aria-label={p["aria-label"]}>
      {children}
    </div>
  ),
  TileLayer: ({ url, attribution }: { url: string; attribution: string }) => <div data-testid="tiles" data-url={url} dangerouslySetInnerHTML={{ __html: attribution }} />,
  // react-leaflet applies className only from the prop (pathOptions.className is ignored after creation).
  Polyline: ({ pathOptions, className }: { pathOptions: { color: string; dashArray?: string }; className?: string }) => (
    <div data-testid="line" data-color={pathOptions.color} data-dash={pathOptions.dashArray ?? ""} data-class={className ?? ""} />
  ),
  CircleMarker: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div data-testid="marker" data-class={className}>
      {children}
    </div>
  ),
  Tooltip: ({ children, permanent }: { children: ReactNode; permanent?: boolean }) => <span data-permanent={String(!!permanent)}>{children}</span>,
  useMap: () => map,
  useMapEvents: (h: { click: typeof clickHandler }) => {
    clickHandler = h.click;
    return map;
  },
}));

const { TripMap } = await import("./TripMap");

const layers: RouteLayers = {
  lines: [
    { key: "0-walk", positions: [[24.9, 67], [24.901, 67]], dashed: true },
    { key: "1-bus", positions: [[24.901, 67], [24.95, 67]], dashed: false },
  ],
  markers: [
    { kind: "start", position: [24.9, 67], label: "Start: Home", showLabel: true },
    { kind: "stop", position: [24.901, 67], label: "Alpha Stop", showLabel: true },
    { kind: "end", position: [24.95, 67], label: "Destination: UBIT", showLabel: true },
  ],
  vias: [[24.92, 67]],
  bounds: [[24.9, 67], [24.95, 67]],
};

describe("TripMap", () => {
  test("OpenStreetMap tiles with attribution", () => {
    render(<TripMap layers={null} pinMode={false} onPin={() => {}} />);
    expect(screen.getByTestId("tiles").getAttribute("data-url")).toBe("https://tile.openstreetmap.org/{z}/{x}/{y}.png");
    expect(screen.getByText("OpenStreetMap")).toBeTruthy();
    expect(screen.getByTestId("tiles").textContent).toContain("contributors");
  });

  test("selected route in route red: walks dashed, rides solid, white casing under each; markers labelled", () => {
    render(<TripMap layers={layers} pinMode={false} onPin={() => {}} label="Map of option 1" />);
    const red = screen.getAllByTestId("line").filter((l) => l.getAttribute("data-class") === "kc-route-line");
    expect(red.map((l) => l.getAttribute("data-color"))).toEqual(["#D0201A", "#D0201A"]);
    expect(red.map((l) => l.getAttribute("data-dash") !== "")).toEqual([true, false]);
    expect(screen.getAllByTestId("line").filter((l) => l.getAttribute("data-class") === "kc-route-casing")).toHaveLength(2);
    expect(screen.getAllByTestId("marker").map((m) => m.getAttribute("data-class"))).toEqual(["kc-map-via", "kc-map-start", "kc-map-stop", "kc-map-end"]);
    // Start, every stop where you get on, change or get off, and the destination keep their label on screen.
    expect(screen.getByText("Destination: UBIT").getAttribute("data-permanent")).toBe("true");
    expect(screen.getByText("Alpha Stop").getAttribute("data-permanent")).toBe("true");
    expect(screen.getByTestId("map").getAttribute("aria-label")).toBe("Map of option 1");
    expect(map.fitBounds).toHaveBeenCalledWith(layers.bounds, expect.objectContaining({ padding: [56, 56], maxZoom: 16 }));
  });

  test("pin mode: a click on the map sets the start", () => {
    const onPin = vi.fn();
    render(<TripMap layers={null} pinMode onPin={onPin} />);
    clickHandler!({ latlng: { lat: 24.92, lng: 67.09 } });
    expect(onPin).toHaveBeenCalledWith({ lat: 24.92, lng: 67.09 });
  });

  test("not in pin mode: a click does nothing", () => {
    const onPin = vi.fn();
    render(<TripMap layers={null} pinMode={false} onPin={onPin} />);
    clickHandler!({ latlng: { lat: 24.92, lng: 67.09 } });
    expect(onPin).not.toHaveBeenCalled();
  });
});
