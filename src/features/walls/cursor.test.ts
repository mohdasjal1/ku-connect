import { expect, test } from "vitest";
import { decodeCursor, encodeCursor } from "./cursor";

test("round-trips newest and top cursors", () => {
  const newest = { kind: "newest", createdAt: "2026-12-19T10:00:00.000Z", id: "0b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c" } as const;
  const top = { kind: "top", offset: 40 } as const;
  expect(decodeCursor(encodeCursor(newest))).toEqual(newest);
  expect(decodeCursor(encodeCursor(top))).toEqual(top);
});

test("cursor is url-safe", () => {
  expect(encodeCursor({ kind: "top", offset: 20 })).toMatch(/^[A-Za-z0-9_-]+$/);
});

test("garbage and wrong shapes decode to null", () => {
  for (const bad of ["", "!!!", "eyJ9", btoa(JSON.stringify({ kind: "newest", createdAt: "nope", id: "x" }))]) {
    expect(decodeCursor(bad)).toBeNull();
  }
});

test("negative or fractional offset decodes to null", () => {
  expect(decodeCursor(encodeCursor({ kind: "top", offset: -1 }))).toBeNull();
  expect(decodeCursor(encodeCursor({ kind: "top", offset: 1.5 }))).toBeNull();
});
