import { describe, expect, test } from "vitest";
import { areasQuerySchema, planSchema, savedSchema } from "./schemas";

// T-11: request validation for the trip API (API_CONTRACTS §5).
const id = "6f1c2c5e-1d2a-4b7e-9f00-0a1b2c3d4e5f";

describe("planSchema", () => {
  test("accepts an area id or a pin", () => {
    expect(planSchema.safeParse({ from: { areaId: id }, departmentId: id, direction: "to_ku" }).success).toBe(true);
    expect(planSchema.safeParse({ from: { lat: 24.92, lng: 67.09 }, departmentId: id, direction: "to_home" }).success).toBe(true);
  });

  test.each([
    ["empty from", { from: {}, departmentId: id, direction: "to_ku" }],
    ["latitude out of range", { from: { lat: 95, lng: 67 }, departmentId: id, direction: "to_ku" }],
    ["longitude out of range", { from: { lat: 24.9, lng: 181 }, departmentId: id, direction: "to_ku" }],
    ["coordinates as text", { from: { lat: "24.9", lng: "67.0" }, departmentId: id, direction: "to_ku" }],
    ["unknown direction", { from: { areaId: id }, departmentId: id, direction: "sideways" }],
    ["department not a UUID", { from: { areaId: id }, departmentId: "ubit", direction: "to_ku" }],
    ["area id not a UUID", { from: { areaId: "gulshan" }, departmentId: id, direction: "to_ku" }],
  ])("rejects %s", (_, body) => {
    expect(planSchema.safeParse(body).success).toBe(false);
  });
});

describe("savedSchema", () => {
  test("label and department are optional; blank becomes undefined", () => {
    expect(savedSchema.parse({ lat: 24.92, lng: 67.09, label: "  ", departmentId: "" })).toEqual({ lat: 24.92, lng: 67.09 });
    expect(savedSchema.parse({ lat: 24.92, lng: 67.09, label: " Home ", departmentId: id })).toEqual({ lat: 24.92, lng: 67.09, label: "Home", departmentId: id });
  });

  test("rejects missing or out-of-range coordinates and long labels", () => {
    expect(savedSchema.safeParse({ lat: 24.92 }).success).toBe(false);
    expect(savedSchema.safeParse({ lat: -91, lng: 67 }).success).toBe(false);
    expect(savedSchema.safeParse({ lat: 24.9, lng: 67, label: "x".repeat(81) }).success).toBe(false);
  });
});

describe("areasQuerySchema", () => {
  test("blank q is no filter; long q is rejected", () => {
    expect(areasQuerySchema.parse({ q: " " })).toEqual({});
    expect(areasQuerySchema.safeParse({ q: "x".repeat(81) }).success).toBe(false);
  });
});
