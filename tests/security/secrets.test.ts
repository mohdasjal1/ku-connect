import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

// T-18: no secret in the repository or in the client bundle. Secret values come from .env.local (never printed);
// the bundle check needs a build (`npm run build`). Only NEXT_PUBLIC_* values may reach the browser.

const SERVER_ONLY = ["SUPABASE_SERVICE_ROLE_KEY", "DATABASE_URL", "DIRECT_URL", "DEMO_PASSWORD_STUDENT", "DEMO_PASSWORD_ADMIN"];

function secretValues(): Map<string, string> {
  const out = new Map<string, string>();
  for (const name of SERVER_ONLY) {
    const v = process.env[name];
    if (v && v.length >= 8) out.set(name, v);
  }
  // The database password alone (a URL's secret part) is also a secret.
  for (const name of ["DATABASE_URL", "DIRECT_URL"]) {
    try {
      const pw = decodeURIComponent(new URL(process.env[name] ?? "").password);
      if (pw.length >= 6) out.set(`${name} password`, pw);
    } catch {
      /* not set */
    }
  }
  return out;
}

/**
 * Does `text` contain the secret? Long values (keys, URLs, passwords of 12+ characters) match anywhere. A short
 * demo password such as "12345678" also occurs inside library code ("0123456789"), so it only counts when it
 * stands alone as a quoted string.
 */
function leaks(text: string, value: string): boolean {
  if (value.length >= 12) return text.includes(value);
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(["'\`])${escaped}\\1`).test(text);
}

function walk(dir: string, files: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p, files);
    else files.push(p);
  }
  return files;
}

/** The role claim of a Supabase key (a JWT) without verifying it; null when not a JWT. */
function jwtRole(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")).role ?? null;
  } catch {
    return null;
  }
}

describe("secrets (T-18)", () => {
  test("the matcher itself: finds a standalone short secret, ignores it inside library digits, finds long ones anywhere", () => {
    expect(leaks('x="12345678";', "12345678")).toBe(true);
    expect(leaks("0123456789ABC", "12345678")).toBe(false);
    expect(leaks("prefix-a-long-secret-value-suffix", "a-long-secret-value")).toBe(true);
  });

  test("the secrets to look for are configured (otherwise the scans below prove nothing)", () => {
    const found = secretValues();
    expect(found.has("SUPABASE_SERVICE_ROLE_KEY")).toBe(true);
    expect(found.has("DATABASE_URL")).toBe(true);
  });

  test("no tracked file contains a server-only value or a service-role JWT; .env files are untracked", () => {
    const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter(Boolean);
    expect(tracked.filter((f) => /(^|\/)\.env(\.|$)/.test(f) && !f.endsWith(".env.example"))).toEqual([]);
    const values = secretValues();
    const hits: string[] = [];
    for (const f of tracked) {
      if (!existsSync(f) || /\.(png|jpg|jpeg|gif|webp|ico|woff2?|pdf|xlsx)$/i.test(f) || f === "package-lock.json") continue;
      const text = readFileSync(f, "utf8");
      for (const [name, v] of values) if (leaks(text, v)) hits.push(`${f}: ${name}`);
      for (const m of text.matchAll(/eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,}/g)) if (jwtRole(m[0]) === "service_role") hits.push(`${f}: service_role JWT`);
    }
    expect(hits).toEqual([]);
  });

  test("the built client bundle (.next/static) has no server-only value, no service_role JWT, no 'service_role' key name", () => {
    expect(existsSync(".next/static"), "run `npm run build` first").toBe(true);
    const values = secretValues();
    const hits: string[] = [];
    const files = walk(".next/static").filter((f) => /\.(js|css|html|json|map|txt)$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      for (const [name, v] of values) if (leaks(text, v)) hits.push(`${f}: ${name}`);
      for (const m of text.matchAll(/eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,}/g)) if (jwtRole(m[0]) === "service_role") hits.push(`${f}: service_role JWT`);
      if (/SUPABASE_SERVICE_ROLE_KEY/.test(text)) hits.push(`${f}: SUPABASE_SERVICE_ROLE_KEY name`);
    }
    expect(hits).toEqual([]);
  });

  test("the only Supabase key shipped to the browser is the anon/publishable one", () => {
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
    const role = jwtRole(anon);
    if (role !== null) expect(role).toBe("anon"); // new-style sb_publishable_ keys are not JWTs
    expect(anon).not.toEqual(process.env.SUPABASE_SERVICE_ROLE_KEY);
  });
});
