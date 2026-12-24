import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Role } from "../src/app/lib/nutrition";
import { signAccessToken } from "../src/app/lib/tokens";

vi.mock("next/server", async () => {
  const nextServerUrl = pathToFileURL(
    path.resolve(import.meta.dirname, "../../client/node_modules/next/server.js")
  ).href;
  return await import(/* @vite-ignore */ nextServerUrl);
});

const nextServerModule = "next/server";
const proxyPath = pathToFileURL(
  path.resolve(import.meta.dirname, "../../client/src/proxy.ts")
).href;

describe("Next.js proxy auth & rate-limit handling", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.TRUST_PROXY;
  });

  it("verifies a valid access_token locally with zero API profile calls", async () => {
    const { NextRequest } = await import(nextServerModule);
    const { proxy } = await import(/* @vite-ignore */ proxyPath);

    const { token } = await signAccessToken({
      sub: "11111111-1111-4111-8111-111111111111",
      email: "user@kcalio.local",
      role: Role.USER,
      mustChangePassword: false,
    });

    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const req = new NextRequest("http://localhost:3000/dashboard", {
      headers: {
        cookie: `access_token=${token}; refresh_token=valid-refresh`,
      },
    });

    const res = await proxy(req);
    expect(res.status).toBe(200);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rewrites loopback NEXT_PUBLIC_API_URL hostname to match browser and preserves /api/v1", async () => {
    const envPath = pathToFileURL(
      path.resolve(import.meta.dirname, "../../client/src/lib/env.ts")
    ).href;
    const { getClientApiBaseUrl } = await import(/* @vite-ignore */ envPath);

    const prevApiUrl = process.env.NEXT_PUBLIC_API_URL;
    const prevWindow = (globalThis as { window?: unknown }).window;
    try {
      (globalThis as { window?: unknown }).window = {
        location: { hostname: "127.0.0.1" },
      };

      process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000";
      expect(getClientApiBaseUrl()).toBe("http://127.0.0.1:5000/api/v1");

      process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api/v1";
      expect(getClientApiBaseUrl()).toBe("http://127.0.0.1:5000/api/v1");
    } finally {
      process.env.NEXT_PUBLIC_API_URL = prevApiUrl;
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  });

  it("keeps auth cookies and sets transient error header on 429 from refresh call", async () => {
    const { NextRequest } = await import(nextServerModule);
    const { AUTH_TRANSIENT_ERROR_HEADER, proxy } = await import(
      /* @vite-ignore */ proxyPath
    );

    process.env.TRUST_PROXY = "true";
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "Too many requests" }), {
        status: 429,
        headers: { "content-type": "application/json" },
      })
    );

    const req = new NextRequest("http://localhost:3000/dashboard", {
      headers: {
        cookie: "access_token=expired.jwt.token; refresh_token=valid-refresh",
        "x-forwarded-for": "203.0.113.10",
      },
    });

    const res = await proxy(req);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, fetchInit] = fetchSpy.mock.calls[0]!;
    expect((fetchInit?.headers as Record<string, string>)["x-forwarded-for"]).toBe(
      "203.0.113.10"
    );

    // Must NOT redirect to /login and must NOT clear auth cookies
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
    const setCookieHeader = res.headers.get("set-cookie") ?? "";
    expect(setCookieHeader).not.toContain("access_token=;");
    expect(setCookieHeader).not.toContain("refresh_token=;");
    expect(res.headers.get("x-middleware-request-" + AUTH_TRANSIENT_ERROR_HEADER)).toBe(
      "429"
    );
  });

  it("clears auth cookies and redirects to /login when refresh returns 401", async () => {
    const { NextRequest } = await import(nextServerModule);
    const { proxy } = await import(/* @vite-ignore */ proxyPath);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 401 }));

    const req = new NextRequest("http://localhost:3000/dashboard", {
      headers: {
        cookie: "access_token=expired; refresh_token=revoked",
      },
    });

    const res = await proxy(req);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login");
    const setCookies = res.headers.getSetCookie();
    expect(setCookies.some((c: string) => c.startsWith("access_token=;"))).toBe(true);
    expect(setCookies.some((c: string) => c.startsWith("refresh_token=;"))).toBe(true);
  });
});
