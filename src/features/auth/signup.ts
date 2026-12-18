import { fieldErrors, signupSchema } from "./schemas";
import { checkVoucher } from "./voucher";

// Signup use case (S03, FR-002…FR-004, BR-001, BR-024, Q-20): one request creates the Supabase Auth
// user, stores the voucher in the private bucket and creates the app User row. Any failure after the
// auth user exists undoes what was done, so a half-created account never remains.
// I/O is injected (SignupDeps) so the rollback paths are unit-tested; production deps live in signup-deps.ts.

export type SignupDeps = {
  findBatch(q: { facultyId: string; departmentId: string; programId: string; intakeYear: number }): Promise<{ batchId: string; departmentId: string } | null>;
  emailInUse(email: string): Promise<boolean>;
  createAuthUser(u: { email: string; password: string; name: string }): Promise<{ ok: true; userId: string } | { ok: false; reason: "EMAIL_TAKEN" }>;
  deleteAuthUser(userId: string): Promise<void>;
  uploadVoucher(path: string, bytes: Uint8Array, mimeType: string): Promise<void>;
  removeVoucher(path: string): Promise<void>;
  createAppUser(row: {
    id: string;
    name: string;
    email: string;
    batchId: string;
    departmentId: string;
    voucher: { filePath: string; mimeType: string; sizeBytes: number };
  }): Promise<void>;
  newId(): string;
};

export type VoucherFile = { head: Uint8Array; bytes: Uint8Array; size: number };

export type SignupResult =
  | { ok: true; userId: string }
  | { ok: false; status: 400 | 409 | 500; code: "VALIDATION" | "VOUCHER_TYPE" | "VOUCHER_SIZE" | "EMAIL_TAKEN" | "SERVER_ERROR"; message: string; fields?: Record<string, string> };

const EMAIL_TAKEN = "An account already uses this email. Log in instead?";

export async function signup(form: Record<string, unknown>, voucher: VoucherFile | null, deps: SignupDeps): Promise<SignupResult> {
  const parsed = signupSchema.safeParse(form);
  if (!parsed.success) {
    return { ok: false, status: 400, code: "VALIDATION", message: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };
  }
  const input = parsed.data;

  if (!voucher || voucher.size === 0) {
    return { ok: false, status: 400, code: "VOUCHER_TYPE", message: "Upload your fee voucher.", fields: { voucher: "Upload a JPG, PNG or PDF of your fee voucher." } };
  }
  const check = checkVoucher(voucher.head, voucher.size);
  if (!check.ok) {
    const message = check.code === "VOUCHER_SIZE" ? "That file is over 5 MB. Try a smaller photo or PDF." : "Upload a JPG, PNG or PDF.";
    return { ok: false, status: 400, code: check.code, message, fields: { voucher: message } };
  }

  const batch = await deps.findBatch(input);
  if (!batch) {
    return { ok: false, status: 400, code: "VALIDATION", message: "Check your program details.", fields: { intakeYear: "Choose a program and intake year from the list." } };
  }

  if (await deps.emailInUse(input.email)) {
    return { ok: false, status: 409, code: "EMAIL_TAKEN", message: EMAIL_TAKEN, fields: { email: EMAIL_TAKEN } };
  }

  const created = await deps.createAuthUser({ email: input.email, password: input.password, name: input.name });
  if (!created.ok) {
    return { ok: false, status: 409, code: "EMAIL_TAKEN", message: EMAIL_TAKEN, fields: { email: EMAIL_TAKEN } };
  }
  const userId = created.userId;

  // Random object name under the user's folder (CODING_STANDARDS "Uploads").
  const filePath = `${userId}/${deps.newId()}.${check.extension}`;
  let uploaded = false;
  try {
    await deps.uploadVoucher(filePath, voucher.bytes, check.mimeType);
    uploaded = true;
    await deps.createAppUser({
      id: userId,
      name: input.name,
      email: input.email,
      batchId: batch.batchId,
      departmentId: batch.departmentId,
      voucher: { filePath, mimeType: check.mimeType, sizeBytes: voucher.size },
    });
    return { ok: true, userId };
  } catch {
    // Roll back in reverse order; keep going even if one undo step fails.
    if (uploaded) await deps.removeVoucher(filePath).catch(() => undefined);
    await deps.deleteAuthUser(userId).catch(() => undefined);
    return { ok: false, status: 500, code: "SERVER_ERROR", message: "We couldn't create your account. Please try again." };
  }
}
