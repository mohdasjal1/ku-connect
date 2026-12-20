import { z } from "zod";

// T-15 admin users query (API_CONTRACTS §7). Shared by the route and its tests.

const optionalText = z
  .string()
  .trim()
  .max(120, "Search is too long.")
  .optional()
  .transform((v) => (v ? v : undefined));

export const ADMIN_USER_STATUSES = ["active", "banned", "reported"] as const;
export type AdminUserStatusFilter = (typeof ADMIN_USER_STATUSES)[number];

export const adminUsersQuerySchema = z.object({
  q: optionalText,
  status: z
    .enum(ADMIN_USER_STATUSES, { message: "Unknown status." })
    .optional()
    .or(z.literal("").transform(() => undefined)),
  cursor: z.string().regex(/^\d{1,6}$/, "Bad cursor.").optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;
