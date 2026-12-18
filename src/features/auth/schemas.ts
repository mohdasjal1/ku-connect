import { z } from "zod";

// Shared request/form schemas for auth (Q-23 Zod). Messages are the approved copy from S02/S03/S04/S24.
// The API is the authority (business rules enforced server-side); forms reuse these for early feedback.

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ message: "Enter a full email address, like name@gmail.com." }));

const newPassword = z
  .string()
  .min(8, { message: "Use at least 8 characters." })
  .max(72, { message: "Use 72 characters or fewer." }); // bcrypt only uses the first 72 bytes

export const signupSchema = z.object({
  name: z.string().trim().min(1, { message: "Enter your full name." }).max(80, { message: "Use 80 characters or fewer." }),
  email,
  password: newPassword,
  facultyId: z.uuid({ message: "Choose your faculty." }),
  departmentId: z.uuid({ message: "Choose your department." }),
  programId: z.uuid({ message: "Choose your program." }),
  intakeYear: z.coerce.number({ message: "Choose your intake year." }).int({ message: "Choose your intake year." }),
});
export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, { message: "Enter your email." }),
  password: z.string().min(1, { message: "Enter your password." }),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Passwords don't match.", path: ["confirm"] });

export const demoLoginSchema = z.object({ demoAccountId: z.string().min(1) });

/** First message per field, for the API's `fields` error body and form errors. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
