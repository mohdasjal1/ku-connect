// Tiny HTTP client with a cookie jar, so tests behave like one browser session against the running app.

export const BASE_URL = process.env.API_BASE_URL ?? "http://localhost:3000";

export class Session {
  private jar = new Map<string, string>();

  async fetch(path: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    if (this.jar.size) headers.set("cookie", [...this.jar].map(([k, v]) => `${k}=${v}`).join("; "));
    const res = await fetch(BASE_URL + path, { ...init, headers, redirect: "manual" });
    for (const line of res.headers.getSetCookie()) {
      const [pair, ...attrs] = line.split(";");
      const eq = pair.indexOf("=");
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      const expired = attrs.some((a) => /max-age=0\b/i.test(a.trim())) || value === "";
      if (expired) this.jar.delete(name);
      else this.jar.set(name, value);
    }
    return res;
  }

  json(path: string, body: unknown, method = "POST") {
    return this.fetch(path, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  }

  /** The Cookie header this session would send now (to replay it after the jar changes). */
  cookieHeader(): string {
    return [...this.jar].map(([k, v]) => `${k}=${v}`).join("; ");
  }

  hasSession() {
    return [...this.jar.keys()].some((k) => k.startsWith("sb-") && k.includes("auth-token"));
  }
}

export async function assertServerUp() {
  try {
    await fetch(BASE_URL, { redirect: "manual" });
  } catch {
    throw new Error(`No app at ${BASE_URL}. Start it first: npm run build && npm run start`);
  }
}
