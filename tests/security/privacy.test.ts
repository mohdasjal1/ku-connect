import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { Session, assertServerUp } from "../api/client";
import { adminSession, cleanup, createStudent, db, type Student } from "./fixtures";

// T-18. AC16: no other student's email, voucher, filePath or home location in any student-facing response.
// AC17: the browser cannot write (RLS, tests/db) and every admin route refuses students and visitors.
// The scanner has two layers: planted marker values must not appear anywhere in the raw response text, and
// objects other than the viewer's own must not carry private keys.

let viewer: Student; // A: the student whose responses are scanned
let mate: Student; // B: same batch, has a voucher, a saved home, a post, a reply, and sent A a request
let other: Student; // C: another department
let postId: string;
let conversationId: string;

const PRIVATE_KEYS = /^(email|voucher\w*|file_?path|home\w*|saved_?home|lat|lng)$/i;
// Keys that are public in a trip response (stops and legs) or belong to the viewer (/api/me, /api/trip/saved).
const OWN_OR_PUBLIC = new Set(["/api/me", "/api/trip/saved", "/api/trip/areas", "/api/trip/destinations", "/api/trip/plan"]);

function privateKeys(value: unknown, path = ""): string[] {
  if (Array.isArray(value)) return value.flatMap((v, i) => privateKeys(v, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => [...(PRIVATE_KEYS.test(k) ? [`${path}.${k}`] : []), ...privateKeys(v, `${path}.${k}`)]);
  }
  return [];
}

function markers(...students: Student[]): string[] {
  return students.flatMap((s) => [s.secrets.email, s.secrets.voucherPath, s.secrets.homeLabel, String(Number(s.secrets.lat)), String(Number(s.secrets.lng)), "t18-private-"]);
}

async function scan(session: Session, path: string, init?: RequestInit, forbid: string[] = markers(mate, other)) {
  const res = await session.fetch(path, init);
  const text = await res.text();
  expect(res.status, `${path} → ${res.status} ${text.slice(0, 120)}`).toBeLessThan(500);
  for (const m of forbid) expect(text.includes(m), `${path} leaks "${m}"`).toBe(false);
  if (!OWN_OR_PUBLIC.has(path.split("?")[0])) {
    let body: unknown = null;
    try {
      body = JSON.parse(text);
    } catch {
      /* not JSON */
    }
    expect(privateKeys(body), `${path} has private keys`).toEqual([]);
  }
  return { status: res.status, text };
}

describe("the scanner itself (a scanner that cannot fail proves nothing)", () => {
  test("flags private keys at any depth, and ignores harmless ones", () => {
    expect(privateKeys({ items: [{ name: "Sana", author: { email: "a@b.c" } }] })).toEqual([".items[0].author.email"]);
    expect(privateKeys({ voucherUrl: "x", filePath: "y", lat: 1, homeLat: 2 }).length).toBe(4);
    expect(privateKeys({ name: "Sana", department: { shortName: "UBIT" }, points: 3 })).toEqual([]);
  });
});

beforeAll(async () => {
  await assertServerUp();
  viewer = await createStudent("T18 Viewer", "bscs2027", false);
  mate = await createStudent("T18 Mate", "bscs2027");
  other = await createStudent("T18 Other", "pharmd2024");
  const post = await db.post.create({ data: { scope: "BATCH", scopeId: mate.batchId, authorId: mate.id, title: "T18 batch post", body: "hello", tags: [] } });
  postId = post.id;
  await db.reply.create({ data: { postId, authorId: mate.id, body: "T18 reply" } });
  await db.post.create({ data: { scope: "GENERAL", authorId: other.id, title: "T18 general post", body: "from another department", tags: [] } });
  const [a, b] = viewer.id < mate.id ? [viewer.id, mate.id] : [mate.id, viewer.id];
  const conversation = await db.conversation.create({ data: { userAId: a, userBId: b, requesterId: mate.id, status: "REQUESTED" } });
  conversationId = conversation.id;
  await db.message.create({ data: { conversationId, senderId: mate.id, body: "T18 hello from the mate" } });
});

afterAll(cleanup);

describe("AC16: another student's email, voucher, file path and home never appear (viewer's responses)", () => {
  test("planted data exists and is the mate's own (control: the mate sees own email in /api/me)", async () => {
    const own = await scan(mate.session, "/api/me", undefined, []);
    expect(own.text).toContain(mate.secrets.email);
    const home = await scan(mate.session, "/api/trip/saved", undefined, []);
    expect(home.text).toContain(mate.secrets.homeLabel);
  });

  test("GET /api/me is the viewer's own, with nothing of the mate", async () => {
    const r = await scan(viewer.session, "/api/me");
    expect(r.text).toContain(viewer.secrets.email);
  });

  const reads: [string, () => string][] = [
    ["people in my batch", () => "/api/batch/members?limit=50"],
    ["people search by name", () => "/api/people?q=T18"],
    ["people search by the mate's email", () => `/api/people?q=${encodeURIComponent(mate.secrets.email)}`],
    ["one person", () => `/api/people/${mate.id}`],
    ["batch wall", () => `/api/walls/batch/${viewer.batchId}/posts?limit=50`],
    ["department wall", () => `/api/walls/department/${viewer.departmentId}/posts?limit=50`],
    ["general wall", () => "/api/walls/general/posts?limit=50"],
    ["post with replies", () => `/api/posts/${postId}`],
    ["inbox (requests)", () => "/api/conversations?tab=requests&limit=50"],
    ["inbox (all)", () => "/api/conversations?limit=50"],
    ["one conversation", () => `/api/conversations/${conversationId}`],
    ["unread count", () => "/api/conversations/unread-count"],
    ["blocked list", () => "/api/blocks"],
    ["saved home (viewer has none)", () => "/api/trip/saved"],
    ["structure", () => "/api/structure"],
    ["trip areas", () => "/api/trip/areas"],
    ["trip destinations", () => "/api/trip/destinations"],
  ];
  for (const [name, path] of reads) {
    test(`${name}`, async () => {
      const r = await scan(viewer.session, path());
      expect([200, 404]).toContain(r.status);
    });
  }

  test("the viewer's saved home is empty: the mate's is not returned (BR-018)", async () => {
    const res = await viewer.session.fetch("/api/trip/saved");
    expect(await res.json()).toEqual({ home: null, departmentId: null });
  });

  test("plan from the viewer's own pin never echoes anyone's saved home", async () => {
    const dept = await db.department.findFirstOrThrow({ where: { name: "Computer Science (UBIT)" }, select: { id: true } });
    const r = await scan(viewer.session, "/api/trip/plan", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ from: { lat: 24.9215, lng: 67.0925 }, departmentId: dept.id, direction: "to_ku" }),
    });
    expect(r.status).toBe(200);
  });

  test("an error never carries someone else's data (unknown ids)", async () => {
    await scan(viewer.session, "/api/people/00000000-0000-4000-8000-000000000000");
    await scan(viewer.session, "/api/posts/00000000-0000-4000-8000-000000000000");
  });

  test("a student in another department: the viewer cannot see their wall or their person (AC4)", async () => {
    const res = await viewer.session.fetch(`/api/walls/department/${other.departmentId}/posts`);
    expect(res.status).toBe(403);
  });

  test("the viewer's own voucher path is not returned either (the voucher is admin-only)", async () => {
    const own = await createStudent("T18 Self", "bscs2027");
    const res = await own.session.fetch("/api/me");
    const text = await res.text();
    expect(text).not.toContain(own.secrets.voucherPath);
    expect(privateKeys(JSON.parse(text)).filter((k) => /voucher|file/i.test(k))).toEqual([]);
  });
});

describe("AC17: admin routes refuse visitors and students; no route accepts a user id to read another's private data", () => {
  const adminRoutes: [string, string][] = [
    ["GET", "/api/admin/users"],
    ["GET", "/api/admin/users/00000000-0000-4000-8000-000000000000"],
    ["POST", "/api/admin/users/00000000-0000-4000-8000-000000000000/ban"],
    ["POST", "/api/admin/users/00000000-0000-4000-8000-000000000000/unban"],
    ["GET", "/api/admin/reports"],
    ["POST", "/api/admin/reports/post/00000000-0000-4000-8000-000000000000/remove"],
    ["POST", "/api/admin/reports/post/00000000-0000-4000-8000-000000000000/dismiss"],
    ["POST", "/api/admin/reports/reply/00000000-0000-4000-8000-000000000000/remove"],
    ["POST", "/api/admin/reports/reply/00000000-0000-4000-8000-000000000000/dismiss"],
  ];
  for (const [method, path] of adminRoutes) {
    test(`${method} ${path.replace(/[0-9a-f-]{36}/, "{id}")}: visitor 401, student 403`, async () => {
      const init = { method, headers: { "content-type": "application/json" }, body: method === "POST" ? "{}" : undefined };
      expect((await new Session().fetch(path, init)).status).toBe(401);
      expect((await viewer.session.fetch(path, init)).status).toBe(403);
    });
  }

  test("an admin reads a voucher only through the admin API, and a student's detail never reaches a student", async () => {
    const admin = await adminSession();
    const res = await admin.fetch(`/api/admin/users/${mate.id}`);
    expect(res.status).toBe(200);
    const swapped = await viewer.session.fetch(`/api/admin/users/${mate.id}`);
    expect(swapped.status).toBe(403);
    expect(await swapped.text()).not.toContain(mate.secrets.email);
  });

  const studentRoutes = [
    "/api/me",
    "/api/batch/members",
    "/api/people?q=a",
    "/api/conversations",
    "/api/conversations/unread-count",
    "/api/blocks",
    "/api/trip/saved",
    "/api/walls/general/posts",
  ];
  for (const path of studentRoutes) {
    test(`visitor: ${path} → 401 (no session, no data)`, async () => {
      const res = await new Session().fetch(path);
      expect(res.status).toBe(401);
      const text = await res.text();
      for (const m of markers(viewer, mate, other)) expect(text.includes(m)).toBe(false);
    });
  }

  test("a student cannot act as another: writes ignore any user id in the body", async () => {
    const res = await viewer.session.json("/api/posts", { scope: "general", title: "T18 spoof", body: "x", tags: [], authorId: mate.id, userId: mate.id });
    if (res.status === 201) {
      const created = (await res.json()) as { id: string; author: { id: string } };
      expect(created.author.id).toBe(viewer.id);
      expect(created.author.id).not.toBe(mate.id);
    } else {
      expect(res.status).toBe(400); // unknown fields rejected: also fine
    }
  });
});
