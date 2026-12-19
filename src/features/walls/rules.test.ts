import { describe, expect, test } from "vitest";
import {
  POINTS,
  acceptPointsDelta,
  acceptRule,
  canReadWall,
  canWriteWall,
  deletePostRule,
  deletionPointsDelta,
  replyDepthRule,
  toDbScope,
  toParamScope,
  voteRule,
} from "./rules";

const student = { role: "STUDENT" as const, batchId: "batch-1", departmentId: "dept-1" };
const admin = { role: "ADMIN" as const, batchId: null, departmentId: null };

describe("wall access (BR-009, AC4, D-219)", () => {
  test("student reads own batch, own department and general", () => {
    expect(canReadWall(student, { scope: "BATCH", scopeId: "batch-1" })).toBe(true);
    expect(canReadWall(student, { scope: "DEPARTMENT", scopeId: "dept-1" })).toBe(true);
    expect(canReadWall(student, { scope: "GENERAL", scopeId: null })).toBe(true);
  });

  test("student cannot read another batch or department", () => {
    expect(canReadWall(student, { scope: "BATCH", scopeId: "batch-2" })).toBe(false);
    expect(canReadWall(student, { scope: "DEPARTMENT", scopeId: "dept-2" })).toBe(false);
  });

  test("a student with no batch never matches a batch wall", () => {
    const orphan = { role: "STUDENT" as const, batchId: null, departmentId: null };
    expect(canReadWall(orphan, { scope: "BATCH", scopeId: "batch-1" })).toBe(false);
  });

  test("admin reads every wall", () => {
    expect(canReadWall(admin, { scope: "BATCH", scopeId: "batch-9" })).toBe(true);
    expect(canReadWall(admin, { scope: "DEPARTMENT", scopeId: "dept-9" })).toBe(true);
  });

  test("admin cannot write, even on general; students write where they read", () => {
    expect(canWriteWall(admin, { scope: "GENERAL", scopeId: null })).toBe(false);
    expect(canWriteWall(student, { scope: "GENERAL", scopeId: null })).toBe(true);
    expect(canWriteWall(student, { scope: "BATCH", scopeId: "batch-2" })).toBe(false);
  });

  test("scope mapping both ways", () => {
    expect(toDbScope("department")).toBe("DEPARTMENT");
    expect(toParamScope("BATCH")).toBe("batch");
  });
});

describe("votes (BR-010)", () => {
  test("own content refused", () => {
    expect(voteRule("u1", "u1")).toBe("OWN_CONTENT");
    expect(voteRule("u1", "u2")).toBeNull();
  });
});

describe("accept (BR-011, D-220)", () => {
  const question = { authorId: "asker", isQuestion: true };
  test("only the asker", () => {
    expect(acceptRule("other", question, "replier")).toBe("FORBIDDEN");
  });
  test("non-asker on a non-question is FORBIDDEN first", () => {
    expect(acceptRule("other", { authorId: "asker", isQuestion: false }, "replier")).toBe("FORBIDDEN");
  });
  test("only on a question", () => {
    expect(acceptRule("asker", { authorId: "asker", isQuestion: false }, "replier")).toBe("NOT_A_QUESTION");
  });
  test("not the asker's own reply", () => {
    expect(acceptRule("asker", question, "asker")).toBe("OWN_CONTENT");
  });
  test("allowed", () => {
    expect(acceptRule("asker", question, "replier")).toBeNull();
  });
});

test("BR-012 a question with an accepted reply cannot be deleted", () => {
  expect(deletePostRule({ acceptedReplyId: "r1" })).toBe("HAS_ACCEPTED_ANSWER");
  expect(deletePostRule({ acceptedReplyId: null })).toBeNull();
});

test("BR-021 two levels of replies at most", () => {
  expect(replyDepthRule(null)).toBeNull();
  expect(replyDepthRule({ parentReplyId: null })).toBeNull();
  expect(replyDepthRule({ parentReplyId: "r1" })).toBe("MAX_DEPTH");
});

describe("points (BR-019, D-218)", () => {
  test("values", () => {
    expect(POINTS).toEqual({ UPVOTE: 2, ACCEPTED: 10 });
  });

  test("first accept gives the new author +10", () => {
    expect(acceptPointsDelta(null, "b", false)).toEqual([{ userId: "b", delta: 10 }]);
  });

  test("changing the accepted reply moves the +10", () => {
    expect(acceptPointsDelta("b", "c", false)).toEqual([
      { userId: "b", delta: -10 },
      { userId: "c", delta: 10 },
    ]);
  });

  test("re-accepting the same reply changes nothing", () => {
    expect(acceptPointsDelta("b", "b", true)).toEqual([]);
  });

  test("moving between two replies by the same author changes nothing", () => {
    expect(acceptPointsDelta("b", "b", false)).toEqual([]);
  });

  test("deletion takes back upvotes and the accepted bonus, summed per author", () => {
    expect(
      deletionPointsDelta([
        { authorId: "a", votes: 1, accepted: false },
        { authorId: "a", votes: 2, accepted: true },
        { authorId: "b", votes: 0, accepted: false },
        { authorId: "c", votes: 4, accepted: false },
      ]),
    ).toEqual([
      { userId: "a", delta: -16 },
      { userId: "c", delta: -8 },
    ]);
  });
});
