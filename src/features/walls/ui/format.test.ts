import { describe, expect, test } from "vitest";
import type { Reply, WallAuthor } from "../types";
import { authorSub, highlightParts, postTime, replyParentId, sortReplies, wallBackLabel, wallHref } from "./format";

const author: WallAuthor = {
  id: "a",
  name: "Rabia Naqvi",
  department: { id: "d", shortName: "Pharmacy" },
  batch: { id: "b", label: "PharmD 2027" },
  points: 4,
};

const reply = (id: string, votes: number, createdAt: string, extra: Partial<Reply> = {}): Reply => ({
  id,
  body: id,
  author,
  voteCount: votes,
  viewerVoted: false,
  isOwn: false,
  isAccepted: false,
  reportedByViewer: false,
  parentReplyId: null,
  children: [],
  createdAt,
  ...extra,
});

describe("authorSub", () => {
  test("department and batch on the general and department walls", () => {
    expect(authorSub(author, true)).toBe("Pharmacy · PharmD 2027");
  });
  test("batch only on the batch wall", () => {
    expect(authorSub(author, false)).toBe("PharmD 2027");
  });
  test("removed user has no sub line", () => {
    expect(authorSub({ id: null, name: "Removed user", department: null, batch: null, points: 0 }, true)).toBe("");
  });
});

describe("postTime (Asia/Karachi)", () => {
  const now = new Date("2026-12-19T12:00:00Z"); // 17:00 in Karachi
  test("minutes and hours today", () => {
    expect(postTime("2026-12-19T11:20:00Z", now)).toBe("40m");
    expect(postTime("2026-12-19T09:00:00Z", now)).toBe("3h");
    expect(postTime("2026-12-19T11:59:40Z", now)).toBe("now");
  });
  test("yesterday, then days, then a date", () => {
    expect(postTime("2026-12-18T12:00:00Z", now)).toBe("Yesterday");
    expect(postTime("2026-12-17T12:00:00Z", now)).toBe("2 days");
    expect(postTime("2026-12-03T12:00:00Z", now)).toBe("3 Dec");
  });
});

describe("sortReplies", () => {
  const a = reply("a", 3, "2026-12-19T08:00:00Z");
  const b = reply("b", 12, "2026-12-19T09:00:00Z");
  const c = reply("c", 1, "2026-12-19T10:00:00Z", { isAccepted: true });
  test("top: accepted first, then most votes", () => {
    expect(sortReplies([a, b, c], "top").map((r) => r.id)).toEqual(["c", "b", "a"]);
  });
  test("newest: accepted first, then newest", () => {
    expect(sortReplies([a, c, b], "newest").map((r) => r.id)).toEqual(["c", "b", "a"]);
    const c2 = { ...c, createdAt: "2026-12-19T07:00:00Z" };
    expect(sortReplies([a, b, c2], "newest").map((r) => r.id)).toEqual(["c", "b", "a"]);
  });
  test("ties on votes keep the oldest first", () => {
    const x = reply("x", 2, "2026-12-19T08:00:00Z");
    const y = reply("y", 2, "2026-12-19T07:00:00Z");
    expect(sortReplies([x, y], "top").map((r) => r.id)).toEqual(["y", "x"]);
  });
});

describe("replyParentId (two levels only, AC6)", () => {
  test("a top-level reply is its own parent", () => {
    expect(replyParentId(reply("t", 0, "2026-12-19T08:00:00Z"))).toBe("t");
  });
  test("a child replies under its parent, never a third level", () => {
    expect(replyParentId(reply("c", 0, "2026-12-19T08:00:00Z", { parentReplyId: "t" }))).toBe("t");
  });
});

describe("highlightParts", () => {
  test("marks case-insensitive matches", () => {
    expect(highlightParts("Best canteen", "CAN")).toEqual([
      { text: "Best ", hit: false },
      { text: "can", hit: true },
      { text: "teen", hit: false },
    ]);
  });
  test("no query: one plain part", () => {
    expect(highlightParts("Hello", "")).toEqual([{ text: "Hello", hit: false }]);
  });
  test("regex characters are literal", () => {
    expect(highlightParts("C++ (help)", "++ (")).toEqual([
      { text: "C", hit: false },
      { text: "++ (", hit: true },
      { text: "help)", hit: false },
    ]);
  });
});

describe("wall links", () => {
  test("href per scope", () => {
    expect(wallHref({ scope: "batch", id: "b1" })).toBe("/batch");
    expect(wallHref({ scope: "general", id: null })).toBe("/walls");
    expect(wallHref({ scope: "department", id: "d1" })).toBe("/walls/department/d1");
  });
  test("back label", () => {
    expect(wallBackLabel({ scope: "department", id: "d1", name: "Computer Science" })).toBe("Computer Science wall");
    expect(wallBackLabel({ scope: "department", id: "d1", name: "Computer Science (UBIT)" })).toBe("Computer Science wall");
    expect(wallBackLabel({ scope: "general", id: null, name: "General" })).toBe("General wall");
    expect(wallBackLabel({ scope: "batch", id: "b", name: "BSCS 2027" })).toBe("My batch wall");
  });
});
