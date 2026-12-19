import { describe, expect, test } from "vitest";
import { EXCERPT_MAX, excerptOf, groupReports, type ReportRow } from "./report-rules";

const at = (min: number) => new Date(Date.UTC(2026, 11, 20, 10, min));
const r = (status: ReportRow["status"], target: { postId?: string; replyId?: string }, min: number): ReportRow => ({
  status,
  postId: target.postId ?? null,
  replyId: target.replyId ?? null,
  createdAt: at(min),
});

describe("groupReports (S21 queue, FR-036)", () => {
  test("open: one item per target with its OPEN count; most reports first, then the latest report", () => {
    const rows = [
      r("OPEN", { postId: "p1" }, 1),
      r("OPEN", { replyId: "r1" }, 2),
      r("OPEN", { replyId: "r1" }, 3),
      r("OPEN", { postId: "p2" }, 9),
      r("DISMISSED", { postId: "p1" }, 0), // an earlier, dismissed report does not count in Open
    ];
    expect(groupReports(rows, "open")).toEqual([
      { targetType: "reply", targetId: "r1", count: 2, lastReportedAt: at(3), status: "open" },
      { targetType: "post", targetId: "p2", count: 1, lastReportedAt: at(9), status: "open" },
      { targetType: "post", targetId: "p1", count: 1, lastReportedAt: at(1), status: "open" },
    ]);
  });

  test("resolved: only targets with nothing open; all their reports count; removed wins over dismissed; newest first", () => {
    const rows = [
      r("DISMISSED", { postId: "p1" }, 1),
      r("DISMISSED", { postId: "p1" }, 2),
      r("REMOVED", { replyId: "r1" }, 5),
      r("DISMISSED", { replyId: "r1" }, 4),
      r("DISMISSED", { postId: "p2" }, 7),
      r("OPEN", { postId: "p2" }, 8), // re-reported after a dismiss: back in Open, not in Resolved
    ];
    expect(groupReports(rows, "resolved")).toEqual([
      { targetType: "reply", targetId: "r1", count: 2, lastReportedAt: at(5), status: "removed" },
      { targetType: "post", targetId: "p1", count: 2, lastReportedAt: at(2), status: "dismissed" },
    ]);
  });

  test("rows with no target are skipped; empty input gives an empty queue", () => {
    expect(groupReports([{ status: "OPEN", postId: null, replyId: null, createdAt: at(0) }], "open")).toEqual([]);
    expect(groupReports([], "resolved")).toEqual([]);
  });
});

describe("excerptOf", () => {
  test("post: title, then the start of the body; reply: its body", () => {
    expect(excerptOf({ title: "Past papers", body: "WhatsApp me" })).toBe("Past papers: WhatsApp me");
    expect(excerptOf({ body: "Nobody cares lol" })).toBe("Nobody cares lol");
  });

  test("whitespace collapsed; long text cut with an ellipsis", () => {
    expect(excerptOf({ body: "  two\n\nlines  " })).toBe("two lines");
    const long = excerptOf({ body: "x".repeat(EXCERPT_MAX + 50) });
    expect(long).toHaveLength(EXCERPT_MAX);
    expect(long.endsWith("…")).toBe(true);
  });
});
