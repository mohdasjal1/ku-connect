// Demo accounts from the approved login screen S02 (names are fictional; emails use example.com).
// Shared by prisma/seed.ts (creates them) and the demo-login route in T-03 (Q-08).
// Passwords are NEVER here: they come from DEMO_PASSWORD_STUDENT / DEMO_PASSWORD_ADMIN at runtime.
// No "server-only" import: the seed script runs outside Next.js.

export type DemoAccount = {
  key: string; // stable id used by POST /api/auth/demo-login { demoAccountId }
  name: string;
  email: string;
  role: "STUDENT" | "ADMIN";
  tag: "fresher" | "senior" | "admin";
  // Students only: which seeded batch they belong to.
  department?: string; // Department.name
  programCode?: string;
  intakeYear?: number;
};

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  { key: "hira", name: "Hira Khan", email: "hira.khan@example.com", role: "STUDENT", tag: "fresher", department: "Computer Science (UBIT)", programCode: "BSCS", intakeYear: 2027 },
  { key: "bilal", name: "Bilal Ahmed", email: "bilal.ahmed@example.com", role: "STUDENT", tag: "senior", department: "Pharmacy", programCode: "PharmD", intakeYear: 2024 },
  { key: "sana", name: "Sana Qureshi", email: "sana.qureshi@example.com", role: "STUDENT", tag: "fresher", department: "Mass Communication", programCode: "BS", intakeYear: 2027 },
  { key: "usman", name: "Usman Raza", email: "usman.raza@example.com", role: "STUDENT", tag: "senior", department: "Business Administration", programCode: "BBA", intakeYear: 2025 },
  { key: "admin", name: "Admin", email: "admin@example.com", role: "ADMIN", tag: "admin" },
];
