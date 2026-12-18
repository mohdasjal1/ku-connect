import "server-only";
import { ApiError } from "./errors";

// Pure access decision, kept separate from session loading so it is unit-tested without a database.
// Step 1 of every API route (CODING_STANDARDS "API route handlers").

export type Role = "STUDENT" | "ADMIN";

/** The signed-in user as the server sees them. Never send this whole object to another student. */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  banned: boolean;
  deletedAt: Date | null;
  batchId: string | null;
  departmentId: string | null;
};

export function assertAccess(user: SessionUser | null, required: Role): SessionUser {
  if (!user || user.deletedAt) {
    throw new ApiError(401, "UNAUTHENTICATED", "Please log in.");
  }
  if (user.banned) {
    // BR-015 / AC22
    throw new ApiError(403, "BANNED", "This account has been banned.");
  }
  if (user.role !== required) {
    // AC24: role is checked on the server for every route, never only in the UI.
    throw new ApiError(403, "FORBIDDEN", "You don't have access to this.");
  }
  return user;
}
