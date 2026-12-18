import type { PublicUserView } from "@/features/messaging/types";
import type { Relation } from "@/features/messaging/rules";

// People API shapes (API_CONTRACTS §3). Shared by the server and the browser. BR-003: name,
// department and batch only, plus the viewer's own relation to that person.

export type { Relation };

export type Person = PublicUserView & {
  id: string;
  relation: Relation;
  /** The viewer's conversation with this person, for "Open chat" / an incoming request. Null when none. */
  conversationId: string | null;
};

export type PeopleResponse = { items: Person[]; total: number; nextCursor: string | null };

export type BatchInfo = {
  id: string;
  /** "BSCS 2027" */
  label: string;
  code: string;
  intakeYear: number;
  programName: string;
  departmentName: string;
  departmentShortName: string;
  /** Everyone active in the batch (the header count), regardless of search or blocks. */
  memberCount: number;
};

export type BatchMembersResponse = PeopleResponse & { batch: BatchInfo | null };
