import "server-only";
import { VOUCHER_BUCKET } from "@/features/auth/signup-deps";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { REMOVED_USER, selfUserSelect, toSelfUser, type SelfUser } from "@/server/serializers";
import { decideProgramChange, PROGRAM_LOCKED_MESSAGE } from "./rules";
import type { ProgramChangeInput } from "./schemas";

// Profile and settings (S17, FR-034). Every function acts on the signed-in student's own row only.

// Several round trips to the Mumbai database: Prisma's default 5 s is too short from a laptop (P2028, D-214).
const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 } as const;

async function self(userId: string): Promise<SelfUser> {
  return toSelfUser(await getDb().user.findUniqueOrThrow({ where: { id: userId }, select: selfUserSelect }));
}

export async function rename(userId: string, name: string): Promise<SelfUser> {
  await getDb().user.update({ where: { id: userId }, data: { name } });
  return self(userId);
}

/** BR-002: one change of department, program or intake. Old posts keep their wall (scopeId). */
export async function changeProgram(userId: string, input: ProgramChangeInput): Promise<SelfUser> {
  const db = getDb();
  const [me, target] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId }, select: { batchId: true, batchChanged: true } }),
    // The three choices must belong together; never trust the client's combination.
    db.batch.findFirst({
      where: { intakeYear: input.intakeYear, programId: input.programId, program: { departmentId: input.departmentId } },
      select: { id: true },
    }),
  ]);
  const decision = decideProgramChange({ batchChanged: me.batchChanged, currentBatchId: me.batchId }, target?.id ?? null);
  if (!decision.ok) throw new ApiError(decision.status, decision.code, decision.message);

  // Conditional update: of two requests at the same moment only one finds batch_changed still false.
  const { count } = await db.user.updateMany({
    where: { id: userId, batchChanged: false },
    data: { batchId: target!.id, departmentId: input.departmentId, batchChanged: true },
  });
  if (count === 0) throw new ApiError(422, "PROGRAM_LOCKED", PROGRAM_LOCKED_MESSAGE);
  return self(userId);
}

export type SavedHomeView = { home: { lat: number; lng: number; label: string | null } | null; departmentId: string | null };

export async function savedHome(userId: string): Promise<SavedHomeView> {
  const row = await getDb().savedHome.findUnique({ where: { userId }, select: { lat: true, lng: true, label: true, departmentId: true } });
  return row ? { home: { lat: row.lat, lng: row.lng, label: row.label }, departmentId: row.departmentId } : { home: null, departmentId: null };
}

export async function removeSavedHome(userId: string): Promise<void> {
  await getDb().savedHome.deleteMany({ where: { userId } });
}

/**
 * BR-023: the account is closed like a ban. Posts, replies, votes and messages stay (shown as
 * "Removed user", chats closed, Q-14); private data goes: email and name scrubbed, saved home,
 * blocks and voucher removed, Supabase Auth user deleted. deletedAt alone already stops login and
 * every API call, so a failed Auth or Storage call after the commit leaves no usable account.
 */
export async function deleteAccount(userId: string): Promise<void> {
  const voucher = await getDb().$transaction(async (db) => {
    await db.user.update({
      where: { id: userId },
      data: { deletedAt: new Date(), name: REMOVED_USER.name, email: `deleted-${userId}@deleted.invalid` },
    });
    await db.savedHome.deleteMany({ where: { userId } });
    await db.block.deleteMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] } });
    const v = await db.voucherUpload.findUnique({ where: { userId }, select: { filePath: true } });
    if (v) await db.voucherUpload.delete({ where: { userId } });
    return v;
  }, TX_OPTIONS);

  const admin = createSupabaseAdminClient();
  if (voucher) {
    const { error } = await admin.storage.from(VOUCHER_BUCKET).remove([voucher.filePath]);
    if (error) console.error("Account deletion: voucher file not removed", error.name);
  }
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) console.error("Account deletion: auth user not deleted", error.name);
}
