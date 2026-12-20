import type { InboxResponse } from "@/features/messaging/types";
import type { BatchMembersResponse } from "@/features/people/types";
import { api, type ApiResult } from "@/lib/api-client";
import type { PlanResult } from "@/features/trip/types";
import type { HomeBatch, HomePost, HomeRequests, HomeTrip } from "./types";

// Home (S05) data, one function per card (INTEGRATION_GUIDE §3). Every card reads a real API:
// batch members, message requests, the walls (T-05) and the saved trip with the trip engine (T-11).

/** Throws on failure so the card shows its error notice with Retry. */
async function must<T>(p: Promise<ApiResult<T>>): Promise<T> {
  const r = await p;
  if (!r.ok) throw new Error(r.error.code);
  return r.data;
}

/** The viewer's batch (title, stamp, member count) and up to 6 batchmates' names. Null without a batch. */
export async function loadBatch(): Promise<HomeBatch | null> {
  const data = await must(api<BatchMembersResponse>("/api/batch/members?limit=7"));
  if (!data.batch) return null;
  return { info: data.batch, mates: data.items.filter((p) => p.relation !== "self").slice(0, 6).map((p) => p.name) };
}

/** Pending incoming requests (S11 Requests tab), first two people named. */
export async function loadRequests(): Promise<HomeRequests> {
  const data = await must(api<InboxResponse>("/api/conversations?tab=requests&limit=2"));
  return {
    count: data.requestCount,
    people: data.items.map((c) => ({ name: c.other.name, department: c.other.department?.shortName ?? null })),
  };
}

// PostSummary fields this page reads (API_CONTRACTS §2).
type PostSummaryLite = { id: string; title: string; answered: boolean; replyCount: number; createdAt: string; author: { name: string } };

async function wallPosts(scope: "batch" | "department", scopeId: string): Promise<HomePost[]> {
  const data = await must(api<{ items: PostSummaryLite[] }>(`/api/walls/${scope}/${scopeId}/posts?sort=newest&limit=3`));
  return data.items.map((p) => ({ id: p.id, title: p.title, authorName: p.author.name, replyCount: p.replyCount, answered: p.answered, createdAt: p.createdAt }));
}

export const loadBatchPosts = (batchId: string) => wallPosts("batch", batchId);
export const loadDepartmentPosts = (departmentId: string) => wallPosts("department", departmentId);

/**
 * The saved trip summary, or null when the student has not saved a home (BR-018: owner only).
 * GET /api/trip/saved, then the best option of POST /api/trip/plan towards KU. The department is the one
 * saved with the home, else the student's own.
 */
export async function loadSavedTrip(own: { id: string; shortName: string } | null): Promise<HomeTrip | null> {
  const saved = await must(api<{ home: { lat: number; lng: number; label: string | null } | null; departmentId: string | null }>("/api/trip/saved"));
  if (!saved.home) return null;
  const departmentId = saved.departmentId ?? own?.id ?? null;
  if (!departmentId) throw new Error("NO_DEPARTMENT");
  const plan = await must(
    api<PlanResult>("/api/trip/plan", { method: "POST", json: { from: { lat: saved.home.lat, lng: saved.home.lng }, departmentId, direction: "to_ku" } }),
  );
  const best = plan.options[0];
  if (!plan.covered || !best) throw new Error("NO_ROUTE");
  return {
    fromLabel: saved.home.label?.trim() || "Home",
    toLabel: own && own.id === departmentId ? own.shortName : "KU",
    totalMinutes: best.totalMinutes,
    fareRs: best.fare.maxRs,
    legs: best.legs.map((l) => ({ mode: l.mode, label: l.mode === "walk" ? "Walk" : (l.routeNumber ?? l.to), minutes: l.minutes })),
  };
}
