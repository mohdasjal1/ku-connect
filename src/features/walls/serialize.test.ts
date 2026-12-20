import { describe, expect, test } from "vitest";
import { bodyPreview, toPost, toPostSummary, toReplyTree, toWallAuthor, type PostRow, type ReplyRow } from "./serialize";

const T0 = new Date("2026-12-19T10:00:00.000Z");
const T1 = new Date("2026-12-19T10:05:00.000Z");

const author = {
  id: "u-hira",
  name: "Hira Khan",
  banned: false,
  deletedAt: null,
  points: 12,
  department: { id: "d-ubit", shortName: "UBIT" },
  batch: { id: "b-1", intakeYear: 2027, program: { code: "BSCS" } },
};

function postRow(over: Partial<PostRow> = {}): PostRow {
  return {
    id: "p1",
    scope: "BATCH",
    scopeId: "b-1",
    authorId: "u-hira",
    title: "Point from Gulshan?",
    body: "Looking for point mates.",
    tags: ["commute"],
    isQuestion: true,
    acceptedReplyId: null,
    createdAt: T0,
    updatedAt: T0,
    author,
    _count: { votes: 3, replies: 2 },
    votes: [],
    reports: [],
    ...over,
  };
}

function replyRow(over: Partial<ReplyRow> & { id: string }): ReplyRow {
  return {
    parentReplyId: null,
    authorId: "u-bilal",
    body: "Yes!",
    removedAt: null,
    createdAt: T0,
    author: { ...author, id: "u-bilal", name: "Bilal Ahmed" },
    _count: { votes: 0 },
    votes: [],
    reports: [],
    ...over,
  };
}

describe("authors (BR-003, BR-020)", () => {
  test("only id, name, department, batch and points", () => {
    const a = toWallAuthor({ ...author, email: "hira@example.com" } as typeof author);
    expect(Object.keys(a).sort()).toEqual(["batch", "department", "id", "name", "points"]);
    expect(a).toEqual({
      id: "u-hira",
      name: "Hira Khan",
      department: { id: "d-ubit", shortName: "UBIT" },
      batch: { id: "b-1", label: "BSCS 2027" },
      points: 12,
    });
  });

  test("banned or deleted author is Removed user with 0 points", () => {
    const removed = { id: null, name: "Removed user", department: null, batch: null, points: 0 };
    expect(toWallAuthor({ ...author, banned: true })).toEqual(removed);
    expect(toWallAuthor({ ...author, deletedAt: T0 })).toEqual(removed);
  });
});

test("bodyPreview cuts at 200 characters", () => {
  expect(bodyPreview("short")).toBe("short");
  expect(bodyPreview("a".repeat(200))).toBe("a".repeat(200));
  expect(bodyPreview("a".repeat(250))).toBe("a".repeat(200) + "…");
});

describe("toPostSummary (API_CONTRACTS §2 PostSummary)", () => {
  test("shape and viewer flags for another student", () => {
    const s = toPostSummary(postRow(), "u-other");
    expect(s).toEqual({
      id: "p1",
      title: "Point from Gulshan?",
      bodyPreview: "Looking for point mates.",
      tags: ["commute"],
      isQuestion: true,
      answered: false,
      author: toWallAuthor(author),
      voteCount: 3,
      viewerVoted: false,
      isOwn: false,
      replyCount: 2,
      createdAt: "2026-12-19T10:00:00.000Z",
      reportedByViewer: false,
    });
  });

  test("own, voted, reported, answered", () => {
    const s = toPostSummary(postRow({ acceptedReplyId: "r1", votes: [{ id: "v" }], reports: [{ id: "x" }] }), "u-hira");
    expect(s.isOwn).toBe(true);
    expect(s.viewerVoted).toBe(true);
    expect(s.reportedByViewer).toBe(true);
    expect(s.answered).toBe(true);
  });
});

test("toPost adds body, wall, acceptedReplyId and updatedAt", () => {
  const p = toPost(postRow({ updatedAt: T1 }), "u-hira", { scope: "batch", id: "b-1", name: "BSCS 2027" });
  expect(p.body).toBe("Looking for point mates.");
  expect(p.wall).toEqual({ scope: "batch", id: "b-1", name: "BSCS 2027" });
  expect(p.acceptedReplyId).toBeNull();
  expect(p.updatedAt).toBe("2026-12-19T10:05:00.000Z");
  expect(p).not.toHaveProperty("bodyPreview");
  expect(p).not.toHaveProperty("authorId");
});

describe("toReplyTree (FR-021, AC6)", () => {
  test("nests children under their parent, oldest first, and marks the accepted reply", () => {
    const tree = toReplyTree(
      [
        replyRow({ id: "r2", createdAt: T1 }),
        replyRow({ id: "r1", createdAt: T0 }),
        replyRow({ id: "c1", parentReplyId: "r1", createdAt: T1, authorId: "u-hira", votes: [{ id: "v" }] }),
      ],
      "u-hira",
      "r2",
    );
    expect(tree.map((r) => r.id)).toEqual(["r1", "r2"]);
    expect(tree[0].children.map((r) => r.id)).toEqual(["c1"]);
    expect(tree[0].children[0]).toMatchObject({ isOwn: true, viewerVoted: true, parentReplyId: "r1", children: [] });
    expect(tree[1].isAccepted).toBe(true);
    expect(tree[0].isAccepted).toBe(false);
    expect(tree[0]).toMatchObject({ voteCount: 0, reportedByViewer: false, body: "Yes!", createdAt: T0.toISOString() });
  });

  test("a removed reply is dropped together with its children", () => {
    const tree = toReplyTree(
      [replyRow({ id: "r1", removedAt: T1 }), replyRow({ id: "c1", parentReplyId: "r1" }), replyRow({ id: "r2" })],
      "u-x",
      null,
    );
    expect(tree.map((r) => r.id)).toEqual(["r2"]);
  });
});
