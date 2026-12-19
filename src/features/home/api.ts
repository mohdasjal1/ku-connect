import type { InboxResponse } from "@/features/messaging/types";
import type { BatchMembersResponse } from "@/features/people/types";
import { api, type ApiResult } from "@/lib/api-client";
import { MOCK_BATCH_POSTS, MOCK_DEPARTMENT_POSTS, MOCK_SAVED_TRIP, mockScenario } from "@/mocks/home";
import type { HomeBatch, HomePost, HomeRequests, HomeTrip } from "./types";

// Home (S05) data, one function per card (INTEGRATION_GUIDE §3: mock at this one boundary; the
// components never know). Batch and requests are real APIs. Walls (T-05) and the trip engine (T-11)
// are not built yet, so their cards use labelled MOCK data until those flags flip.

/** MOCK switch: set true when T-05 (walls API) is DONE, then delete MOCK_BATCH_POSTS / MOCK_DEPARTMENT_POSTS. */
const WALLS_API_READY = false;
/** MOCK switch: set true when T-11 (trip API) is DONE, then delete MOCK_SAVED_TRIP. */
const TRIP_API_READY = false;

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

async function wallPosts(scope: "batch" | "department", scopeId: string, mock: HomePost[]): Promise<HomePost[]> {
  if (!WALLS_API_READY) return mocked(mock, []);
  const data = await must(api<{ items: PostSummaryLite[] }>(`/api/walls/${scope}/${scopeId}/posts?sort=newest&limit=3`));
  return data.items.map((p) => ({ id: p.id, title: p.title, authorName: p.author.name, replyCount: p.replyCount, answered: p.answered, createdAt: p.createdAt }));
}

export const loadBatchPosts = (batchId: string) => wallPosts("batch", batchId, MOCK_BATCH_POSTS);
export const loadDepartmentPosts = (departmentId: string) => wallPosts("department", departmentId, MOCK_DEPARTMENT_POSTS);

/** The saved trip summary, or null when the student has not saved a home (BR-018: owner only). */
export async function loadSavedTrip(): Promise<HomeTrip | null> {
  if (!TRIP_API_READY) return mocked(MOCK_SAVED_TRIP, null);
  // T-11: GET /api/trip/saved, then POST /api/trip/plan with { from: home, departmentId, direction: "to_ku" }
  // and map options[0] (totalMinutes, fare.maxRs, legs) into HomeTrip.
  throw new Error("NOT_IMPLEMENTED");
}

/** MOCK: answers like the API would, including the empty, error and slow states (dev `?mock=`). */
async function mocked<T>(data: T, empty: T): Promise<T> {
  const scenario = mockScenario();
  await new Promise((r) => setTimeout(r, scenario === "slow" ? 3000 : 150));
  if (scenario === "error") throw new Error("MOCK_ERROR");
  return scenario === "empty" ? empty : data;
}
