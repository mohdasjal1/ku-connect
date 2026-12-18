import { DEMO_ACCOUNTS, type DemoAccount } from "@/server/demo-accounts";

// One-click demo sign-in (FR-006, AC3). Q-08: server-only, behind DEMO_LOGIN_ENABLED.
// Q-26: the Admin row is a risk on any deployment real students use, so it needs its own flag,
// DEMO_LOGIN_ADMIN_ENABLED, set only on a demo-only Supabase project.

type Flags = Record<string, string | undefined>; // process.env in production; plain objects in tests

export function visibleDemoAccounts(env: Flags = process.env): DemoAccount[] {
  if (env.DEMO_LOGIN_ENABLED !== "true") return [];
  const adminAllowed = env.DEMO_LOGIN_ADMIN_ENABLED === "true";
  return DEMO_ACCOUNTS.filter((a) => a.role === "STUDENT" || adminAllowed);
}

export function findDemoAccount(key: string, env: Flags = process.env): DemoAccount | null {
  return visibleDemoAccounts(env).find((a) => a.key === key) ?? null;
}
