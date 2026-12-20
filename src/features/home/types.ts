// Home (S05) view shapes. Each card reads its own source, so each has its own state (StateBlock rules:
// loading, empty, error with retry, success), and one slow or failing source never blanks the page.

export type Section<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

/** One compact post row (PostCard compact). Built from PostSummary (API_CONTRACTS §2). */
export type HomePost = {
  id: string;
  title: string;
  authorName: string;
  replyCount: number;
  answered: boolean;
  createdAt: string;
};

/** Pending incoming message requests: the count and the first people, for "Sana (Mass Comm) and …". */
export type HomeRequests = {
  count: number;
  people: { name: string; department: string | null }[];
};

export type TripLegMode = "walk" | "chingchi" | "bus" | "point";

/** The saved trip as the Home card shows it (GET /api/trip/saved + the best option of POST /api/trip/plan). */
export type HomeTrip = {
  fromLabel: string;
  toLabel: string;
  totalMinutes: number;
  fareRs: number | null;
  legs: { mode: TripLegMode; label: string; minutes: number }[];
};

/** The viewer's batch and a few batchmates (names only, BR-003) for the "already here" card. */
export type HomeBatch = {
  info: import("@/features/people/types").BatchInfo;
  /** Up to 6 other members, newest first as the API lists them. */
  mates: string[];
};
