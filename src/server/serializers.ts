import "server-only";

// BR-003 / AC16: the ONLY shape a student ever receives about another student.
// Build it from an explicit allow-list; never spread a database row into a response.

export type PublicUser = {
  id: string | null;
  name: string;
  department: { id: string; shortName: string } | null;
  batch: { id: string; label: string } | null;
};

/** What toPublicUser needs to read. Callers select exactly these fields (and nothing private). */
export type PublicUserSource = {
  id: string;
  name: string;
  banned: boolean;
  deletedAt: Date | null;
  department: { id: string; shortName: string } | null;
  batch: { id: string; intakeYear: number; program: { code: string } } | null;
};

/** Banned (BR-015) and deleted (BR-023) users keep their content but lose their identity. */
export const REMOVED_USER: PublicUser = Object.freeze({
  id: null,
  name: "Removed user",
  department: null,
  batch: null,
}) as PublicUser;

/** Prisma `select` that loads exactly what toPublicUser reads. */
export const publicUserSelect = {
  id: true,
  name: true,
  banned: true,
  deletedAt: true,
  department: { select: { id: true, shortName: true } },
  batch: { select: { id: true, intakeYear: true, program: { select: { code: true } } } },
} as const;

export function batchLabel(batch: { intakeYear: number; program: { code: string } }): string {
  return `${batch.program.code} ${batch.intakeYear}`;
}

/** GET /api/me: the signed-in user's own view (API_CONTRACTS §1). Only ever sent to that user. */
export type SelfUser = PublicUser & {
  id: string;
  email: string;
  role: "STUDENT" | "ADMIN";
  points: number;
  batchChanged: boolean;
  createdAt: string;
  /** Full department name for S17 ("Computer Science (UBIT)"); null for the admin. */
  departmentName: string | null;
  program: { id: string; name: string } | null;
  intakeYear: number | null;
};

export type SelfUserSource = Omit<PublicUserSource, "department" | "batch"> & {
  department: { id: string; shortName: string; name: string } | null;
  batch: { id: string; intakeYear: number; program: { id: string; code: string; name: string } } | null;
  email: string;
  role: "STUDENT" | "ADMIN";
  points: number;
  batchChanged: boolean;
  createdAt: Date;
};

export const selfUserSelect = {
  ...publicUserSelect,
  department: { select: { id: true, shortName: true, name: true } },
  batch: { select: { id: true, intakeYear: true, program: { select: { id: true, code: true, name: true } } } },
  email: true,
  role: true,
  points: true,
  batchChanged: true,
  createdAt: true,
} as const;

export function toSelfUser(user: SelfUserSource): SelfUser {
  // Built from the identity fields directly: the owner sees their own name even if a flag is set.
  return {
    id: user.id,
    name: user.name,
    department: user.department ? { id: user.department.id, shortName: user.department.shortName } : null,
    batch: user.batch ? { id: user.batch.id, label: batchLabel(user.batch) } : null,
    email: user.email,
    role: user.role,
    points: user.points,
    batchChanged: user.batchChanged,
    createdAt: user.createdAt.toISOString(),
    departmentName: user.department?.name ?? null,
    program: user.batch ? { id: user.batch.program.id, name: user.batch.program.name } : null,
    intakeYear: user.batch?.intakeYear ?? null,
  };
}

export function toPublicUser(user: PublicUserSource): PublicUser {
  if (user.banned || user.deletedAt) return { ...REMOVED_USER };
  return {
    id: user.id,
    name: user.name,
    department: user.department ? { id: user.department.id, shortName: user.department.shortName } : null,
    batch: user.batch ? { id: user.batch.id, label: batchLabel(user.batch) } : null,
  };
}
