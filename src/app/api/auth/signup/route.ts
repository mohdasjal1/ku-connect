import { signInAndCheck } from "@/features/auth/session";
import { signup } from "@/features/auth/signup";
import { signupDeps } from "@/features/auth/signup-deps";
import { MAX_VOUCHER_BYTES } from "@/features/auth/voucher";
import { ApiError } from "@/server/errors";
import { apiRoute } from "@/server/route";

// POST /api/auth/signup (API_CONTRACTS §1; S03; FR-002…FR-004; AC1, AC2; Q-20).
// multipart/form-data: name, email, password, facultyId, departmentId, programId, intakeYear, voucher(file).
export const POST = apiRoute(async (request) => {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new ApiError(400, "VALIDATION", "Send the signup form as multipart/form-data.");
  }

  const fields: Record<string, unknown> = {};
  for (const key of ["name", "email", "password", "facultyId", "departmentId", "programId", "intakeYear"]) {
    const value = form.get(key);
    fields[key] = typeof value === "string" ? value : "";
  }

  const file = form.get("voucher");
  let voucher = null;
  if (file instanceof File && file.size > 0) {
    // Read the whole file only when it is within the limit; otherwise the size check rejects it.
    const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const bytes = file.size <= MAX_VOUCHER_BYTES ? new Uint8Array(await file.arrayBuffer()) : head;
    voucher = { head, bytes, size: file.size };
  }

  const result = await signup(fields, voucher, signupDeps());
  if (!result.ok) throw new ApiError(result.status, result.code, result.message, result.fields);

  // BR-001: active immediately. Sign the new student in so they land on My batch.
  const user = await signInAndCheck(String(fields.email).trim().toLowerCase(), String(fields.password));
  return Response.json({ user }, { status: 201 });
});
