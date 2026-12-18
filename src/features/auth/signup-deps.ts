import "server-only";
import { randomUUID } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getDb } from "@/server/db";
import type { SignupDeps } from "./signup";

export const VOUCHER_BUCKET = "vouchers";

/** Production wiring for the signup use case: Prisma + Supabase service-role client (server only). */
export function signupDeps(): SignupDeps {
  const db = getDb();
  const admin = createSupabaseAdminClient();

  return {
    async findBatch({ facultyId, departmentId, programId, intakeYear }) {
      // The four choices must belong together; never trust the client's combination.
      const batch = await db.batch.findFirst({
        where: { intakeYear, programId, program: { departmentId, department: { facultyId } } },
        select: { id: true },
      });
      return batch ? { batchId: batch.id, departmentId } : null;
    },

    async emailInUse(email) {
      return (await db.user.count({ where: { email } })) > 0;
    },

    async createAuthUser({ email, password, name }) {
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true, // BR-001: active immediately (Q-07)
        user_metadata: { name },
        app_metadata: { role: "STUDENT" }, // read by proxy.ts for redirects; the DB stays the authority
      });
      if (error) {
        if (error.code === "email_exists" || error.status === 422) return { ok: false, reason: "EMAIL_TAKEN" };
        throw error;
      }
      return { ok: true, userId: data.user.id };
    },

    async deleteAuthUser(userId) {
      const { error } = await admin.auth.admin.deleteUser(userId);
      if (error) throw error;
    },

    async uploadVoucher(path, bytes, mimeType) {
      const { error } = await admin.storage.from(VOUCHER_BUCKET).upload(path, bytes, { contentType: mimeType, upsert: false });
      if (error) throw error;
    },

    async removeVoucher(path) {
      const { error } = await admin.storage.from(VOUCHER_BUCKET).remove([path]);
      if (error) throw error;
    },

    async createAppUser(row) {
      await db.user.create({
        data: {
          id: row.id,
          name: row.name,
          email: row.email,
          role: "STUDENT",
          batchId: row.batchId,
          departmentId: row.departmentId,
          voucher: { create: row.voucher },
        },
      });
    },

    newId: randomUUID,
  };
}
