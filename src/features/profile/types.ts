// Browser-safe response shapes for S17 (the server types live in server-only modules).

type PublicIdentity = {
  department: { id: string; shortName: string } | null;
  batch: { id: string; label: string } | null;
};

/** GET /api/me (SelfUser): only ever the signed-in student's own data. */
export type SelfProfile = PublicIdentity & {
  id: string;
  name: string;
  email: string;
  role: "STUDENT" | "ADMIN";
  points: number;
  batchChanged: boolean;
  createdAt: string;
  departmentName: string | null;
  program: { id: string; name: string } | null;
  intakeYear: number | null;
};

/** GET /api/blocks item. A removed (banned or deleted) user has id null. */
export type BlockedPerson = PublicIdentity & { id: string | null; name: string };

export type SavedHomeResponse = { home: { lat: number; lng: number; label: string | null } | null; departmentId: string | null };

export type Structure = {
  faculties: { id: string; name: string; departments: { id: string; name: string; shortName: string; programs: { id: string; name: string; code: string }[] }[] }[];
  intakeYears: number[];
};
