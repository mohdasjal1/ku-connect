import { describe, expect, test } from "vitest";
import {
  createPostSchema,
  listQuerySchema,
  escapeLike,
  normalizeTag,
  replySchema,
  reportSchema,
  updatePostSchema,
  voteSchema,
} from "./schemas";

const ID = "0b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b8c";
const post = { scope: "batch", scopeId: ID, title: "Anyone from Gulshan?", body: "Looking for point mates.", tags: [] };

function issue(result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }, field: string) {
  return result.error?.issues.find((i) => String(i.path[0] ?? "form") === field)?.message;
}

describe("createPostSchema (BR-016, BR-022, Q-12)", () => {
  test("title required, with the S09 copy", () => {
    for (const title of ["", "   "]) {
      const r = createPostSchema.safeParse({ ...post, title });
      expect(r.success).toBe(false);
      expect(issue(r, "title")).toBe("Add a title. Every post needs one.");
    }
  });

  test("title 151 chars fails, 150 passes", () => {
    expect(createPostSchema.safeParse({ ...post, title: "a".repeat(151) }).success).toBe(false);
    expect(createPostSchema.safeParse({ ...post, title: "a".repeat(150) }).success).toBe(true);
  });

  test("body required and at most 2000", () => {
    expect(createPostSchema.safeParse({ ...post, body: " " }).success).toBe(false);
    expect(createPostSchema.safeParse({ ...post, body: "a".repeat(2001) }).success).toBe(false);
    expect(createPostSchema.safeParse({ ...post, body: "a".repeat(2000) }).success).toBe(true);
  });

  test("title and body are trimmed", () => {
    const r = createPostSchema.parse({ ...post, title: "  Hi  ", body: " x " });
    expect(r.title).toBe("Hi");
    expect(r.body).toBe("x");
  });

  test("tags normalised and deduped", () => {
    const r = createPostSchema.parse({ ...post, tags: ["#Intro", " intro", "Labs"] });
    expect(r.tags).toEqual(["intro", "labs"]);
  });

  test("more than 3 tags fails", () => {
    const r = createPostSchema.safeParse({ ...post, tags: ["a", "b", "c", "d"] });
    expect(r.success).toBe(false);
    expect(issue(r, "tags")).toBe("Use up to 3 tags.");
  });

  test("tag over 30 chars or empty fails", () => {
    expect(createPostSchema.safeParse({ ...post, tags: ["a".repeat(31)] }).success).toBe(false);
    expect(createPostSchema.safeParse({ ...post, tags: ["#"] }).success).toBe(false);
  });

  test("defaults: no tags, not a question", () => {
    const r = createPostSchema.parse({ scope: "general", title: "t", body: "b" });
    expect(r.tags).toEqual([]);
    expect(r.isQuestion).toBe(false);
    expect(r.scopeId ?? null).toBeNull();
  });

  test("scopeId required for batch and department, rejected for general", () => {
    expect(issue(createPostSchema.safeParse({ ...post, scopeId: undefined }), "scopeId")).toBeDefined();
    expect(issue(createPostSchema.safeParse({ ...post, scope: "department", scopeId: null }), "scopeId")).toBeDefined();
    expect(issue(createPostSchema.safeParse({ ...post, scope: "general" }), "scopeId")).toBeDefined();
    expect(createPostSchema.safeParse({ ...post, scope: "general", scopeId: null }).success).toBe(true);
  });

  test("unknown scope and non-uuid scopeId fail", () => {
    expect(createPostSchema.safeParse({ ...post, scope: "faculty" }).success).toBe(false);
    expect(createPostSchema.safeParse({ ...post, scopeId: "abc" }).success).toBe(false);
  });
});

describe("updatePostSchema", () => {
  test("rejects empty object", () => {
    const r = updatePostSchema.safeParse({});
    expect(r.success).toBe(false);
    expect(issue(r, "form")).toBeDefined();
  });

  test("accepts a partial edit with the same limits", () => {
    expect(updatePostSchema.parse({ title: " New " })).toEqual({ title: "New" });
    expect(updatePostSchema.safeParse({ title: "" }).success).toBe(false);
    expect(updatePostSchema.safeParse({ tags: ["a", "b", "c", "d"] }).success).toBe(false);
  });
});

describe("replySchema (BR-016)", () => {
  test("body required and at most 1000", () => {
    expect(replySchema.safeParse({ body: "" }).success).toBe(false);
    expect(replySchema.safeParse({ body: "a".repeat(1001) }).success).toBe(false);
    expect(replySchema.parse({ body: " ok " })).toEqual({ body: "ok" });
  });

  test("parentReplyId must be a uuid when given", () => {
    expect(replySchema.safeParse({ body: "x", parentReplyId: "abc" }).success).toBe(false);
    expect(replySchema.parse({ body: "x", parentReplyId: ID }).parentReplyId).toBe(ID);
  });
});

describe("voteSchema / reportSchema", () => {
  test("target type and uuid id", () => {
    for (const s of [voteSchema, reportSchema]) {
      expect(s.safeParse({ targetType: "post", targetId: ID }).success).toBe(true);
      expect(s.safeParse({ targetType: "reply", targetId: ID }).success).toBe(true);
      expect(s.safeParse({ targetType: "message", targetId: ID }).success).toBe(false);
      expect(s.safeParse({ targetType: "post", targetId: "abc" }).success).toBe(false);
    }
  });
});

describe("listQuerySchema", () => {
  test("defaults", () => {
    expect(listQuerySchema.parse({})).toEqual({ sort: "newest", limit: 20 });
  });

  test("limit 1..50, coerced from the query string", () => {
    expect(listQuerySchema.parse({ limit: "50" }).limit).toBe(50);
    expect(listQuerySchema.safeParse({ limit: "51" }).success).toBe(false);
    expect(listQuerySchema.safeParse({ limit: "0" }).success).toBe(false);
  });

  test("blank q becomes undefined; q is trimmed and at most 100", () => {
    expect(listQuerySchema.parse({ q: "   " }).q).toBeUndefined();
    expect(listQuerySchema.parse({ q: " lab " }).q).toBe("lab");
    expect(listQuerySchema.safeParse({ q: "a".repeat(101) }).success).toBe(false);
  });

  test("tag is normalised; sort must be newest or top", () => {
    expect(listQuerySchema.parse({ tag: "#Labs" }).tag).toBe("labs");
    expect(listQuerySchema.parse({ sort: "top" }).sort).toBe("top");
    expect(listQuerySchema.safeParse({ sort: "old" }).success).toBe(false);
  });
});

test("normalizeTag", () => {
  expect(normalizeTag("  #First-Week ")).toBe("first-week");
});

test("escapeLike makes LIKE wildcards literal", () => {
  expect(escapeLike("100%_done\\")).toBe("100\\%\\_done\\\\");
  expect(escapeLike("plain")).toBe("plain");
});
