import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "./api-client";

afterEach(() => vi.unstubAllGlobals());

const respond = (status: number, body?: unknown) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), { status })));

describe("api()", () => {
  test("sends JSON and returns data on success", async () => {
    respond(200, { user: { id: "1" } });
    const r = await api<{ user: { id: string } }>("/api/auth/login", { method: "POST", json: { email: "a@b.co" } });
    expect(r).toEqual({ ok: true, status: 200, data: { user: { id: "1" } } });
    const [, init] = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(new Headers(init.headers).get("content-type")).toBe("application/json");
    expect(init.body).toBe('{"email":"a@b.co"}');
  });

  test("204 with no body is ok with null data", async () => {
    respond(204);
    expect(await api("/api/auth/logout", { method: "POST" })).toEqual({ ok: true, status: 204, data: null });
  });

  test("passes through the API error body", async () => {
    respond(403, { error: { code: "BANNED", message: "This account has been suspended." } });
    expect(await api("/x")).toEqual({ ok: false, status: 403, error: { code: "BANNED", message: "This account has been suspended." } });
  });

  test("non-JSON failure becomes a generic SERVER_ERROR", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 502 })));
    expect(await api("/x")).toMatchObject({ ok: false, status: 502, error: { code: "SERVER_ERROR" } });
  });

  test("network failure becomes NETWORK with status 0", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
    expect(await api("/x")).toMatchObject({ ok: false, status: 0, error: { code: "NETWORK" } });
  });
});
