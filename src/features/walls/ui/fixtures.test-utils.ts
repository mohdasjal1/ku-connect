import type { PostSummary } from "../types";

// Test fixtures for the walls UI tests (not a test file itself, so importing it registers no tests).

export const summary = (extra: Partial<PostSummary> = {}): PostSummary => ({
  id: "p1",
  title: "Best canteen near UBIT?",
  bodyPreview: "Mostly want something cheap between 11 and 1.",
  tags: ["food"],
  isQuestion: true,
  answered: false,
  author: { id: "u2", name: "Rabia Naqvi", department: { id: "d", shortName: "Pharmacy" }, batch: { id: "b", label: "PharmD 2027" }, points: 4 },
  voteCount: 11,
  viewerVoted: false,
  isOwn: false,
  replyCount: 9,
  createdAt: new Date(Date.now() - 40 * 60_000).toISOString(),
  reportedByViewer: false,
  ...extra,
});
