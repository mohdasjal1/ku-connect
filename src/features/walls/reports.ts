import "server-only";
import type { SessionUser } from "@/server/auth-rules";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { assertWrite } from "./access";
import type { TargetInput } from "./schemas";
import { loadTarget } from "./votes";

// Report a post or reply once, ever (FR-025, BR-014, Q-13). Reported content stays visible until the
// admin removes it (T-16). No reason field (Q-01). Own content cannot be reported (D-220).
export async function reportContent(viewer: SessionUser, input: TargetInput): Promise<void> {
  const target = await loadTarget(input);
  assertWrite(viewer, target.wall);
  if (target.authorId === viewer.id) throw new ApiError(422, "OWN_CONTENT", "You can't report your own post or reply.");
  const key = target.type === "post" ? { postId: target.id } : { replyId: target.id };
  // The unique (reporter, post) / (reporter, reply) constraint makes "once" hold under concurrent taps too.
  const { count } = await getDb().report.createMany({ data: [{ reporterId: viewer.id, ...key }], skipDuplicates: true });
  if (count === 0) throw new ApiError(409, "ALREADY_REPORTED", "You've already reported this.");
}
