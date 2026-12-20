import { z } from "zod";
import { signupSchema } from "@/features/auth/schemas";

// Profile requests (S17, API_CONTRACTS §1). Same name rule and copy as signup.

export const nameSchema = z.object({ name: signupSchema.shape.name });

export const programChangeSchema = signupSchema.pick({ departmentId: true, programId: true, intakeYear: true });
export type ProgramChangeInput = z.infer<typeof programChangeSchema>;

export const deleteAccountSchema = z.object({ confirm: z.literal(true, { message: "Confirm that you want to delete your account." }) });
