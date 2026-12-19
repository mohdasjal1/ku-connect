// MOCK DATA — replace when T-05 (walls) and T-11 (trip) are DONE. Contracts: docs/API_CONTRACTS.md §2, §5.
// Fictional people and copy from the approved S05 prototype. Used only by src/features/home/api.ts.

import type { HomePost, HomeTrip } from "@/features/home/types";

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

export const MOCK_BATCH_POSTS: HomePost[] = [
  { id: "mock-batch-1", title: "Who's coming from Gulshan on the 7th?", authorName: "Ayesha Siddiqui", replyCount: 14, answered: false, createdAt: hoursAgo(2) },
  { id: "mock-batch-2", title: "Is 8 GB RAM enough for first semester?", authorName: "Muhammad Ali Shah", replyCount: 8, answered: false, createdAt: hoursAgo(5) },
  { id: "mock-batch-3", title: "Section A or B, does it matter?", authorName: "Zainab Farooq", replyCount: 6, answered: true, createdAt: hoursAgo(26) },
];

export const MOCK_DEPARTMENT_POSTS: HomePost[] = [
  { id: "mock-dept-1", title: "Which office handles ID cards?", authorName: "Hira Khan", replyCount: 3, answered: true, createdAt: hoursAgo(9) },
  { id: "mock-dept-2", title: "PF lab: bring your own laptop or use the lab?", authorName: "Hamza Tariq", replyCount: 5, answered: false, createdAt: hoursAgo(30) },
];

export const MOCK_SAVED_TRIP: HomeTrip = {
  fromLabel: "Gulshan Block 13",
  toLabel: "UBIT",
  totalMinutes: 64,
  fareRs: 100,
  legs: [
    { mode: "chingchi", label: "Blk 13", minutes: 10 },
    { mode: "bus", label: "W-11", minutes: 14 },
    { mode: "point", label: "Point 9", minutes: 22 },
    { mode: "walk", label: "Walk", minutes: 18 },
  ],
};

/**
 * Development only: `/home?mock=empty|error|slow` shows the other S05 states with the mocked sources.
 * Ignored in production builds.
 */
export type MockScenario = "default" | "empty" | "error" | "slow";

export function mockScenario(): MockScenario {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") return "default";
  const v = new URLSearchParams(window.location.search).get("mock");
  return v === "empty" || v === "error" || v === "slow" ? v : "default";
}
