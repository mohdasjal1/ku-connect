import { z } from "zod";

// Query validation for the People API (API_CONTRACTS §3). Unknown params are ignored.

const cursor = z
  .string()
  .regex(/^\d{1,6}$/, "Invalid cursor.")
  .optional();
const limit = z.coerce.number().int().min(1).max(50).default(20);
const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

export const peopleQuerySchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().max(80, "Search is too long.").optional()),
  departmentId: z.preprocess(emptyToUndefined, z.uuid("Unknown department.").optional()),
  /** Intake year ("Batch" filter on S13): batches are program + year, and the filter offers years. */
  year: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1990).max(2100).optional()),
  cursor,
  limit,
});

export const membersQuerySchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().max(80, "Search is too long.").optional()),
  cursor,
  limit,
});

export type PeopleQuery = z.infer<typeof peopleQuerySchema>;
