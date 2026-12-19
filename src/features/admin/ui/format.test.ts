import { describe, expect, test } from "vitest";
import { departmentBatch, reportsLine, shortDate, statusPill } from "./format";

describe("S20 format", () => {
  test("dates in Karachi time", () => {
    expect(shortDate("2026-12-01T05:00:00.000Z")).toBe("1 Dec 2026");
    expect(shortDate("2026-11-30T20:00:00.000Z")).toBe("1 Dec 2026"); // 01:00 in Karachi
  });

  test("department · batch without the bracketed short name", () => {
    expect(departmentBatch({ department: { id: "d", name: "Computer Science (UBIT)", shortName: "UBIT" }, batch: { id: "b", label: "BSCS 2027" } })).toBe("Computer Science · BSCS 2027");
    expect(departmentBatch({ department: null, batch: null })).toBe("—");
  });

  test("reports line as drawn: '3 (2 replies, 1 post)'", () => {
    expect(reportsLine({ posts: 1, replies: 2 })).toBe("3 (2 replies, 1 post)");
    expect(reportsLine({ posts: 2, replies: 1 })).toBe("3 (1 reply, 2 posts)");
    expect(reportsLine({ posts: 0, replies: 0 })).toBe("None");
    expect(reportsLine({ posts: 0, replies: 1 })).toBe("1 (1 reply)");
  });

  test("status pill: Banned, then N reports, then Active", () => {
    expect(statusPill({ status: "banned", reportCount: 3 })).toEqual({ label: "Banned", tone: "danger" });
    expect(statusPill({ status: "active", reportCount: 3 })).toEqual({ label: "3 reports", tone: "warn" });
    expect(statusPill({ status: "active", reportCount: 1 })).toEqual({ label: "1 report", tone: "warn" });
    expect(statusPill({ status: "active", reportCount: 0 })).toEqual({ label: "Active", tone: "ok" });
  });
});
