import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { updateSession } from "./proxy";

type CookieAdapter = {
  getAll: () => { name: string; value: string }[];
  setAll: (cookies: { name: string; value: string; options?: object }[]) => void;
};

const { env, createServerClient, getClaims } = vi.hoisted(() => ({
  env: { hasEnvVars: true as unknown },
  getClaims: vi.fn(),
  createServerClient: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({ createServerClient }));

// hasEnvVars is read once when lib/utils loads, so expose it through a getter
// that each test can flip.
vi.mock("../utils", () => ({
  get hasEnvVars() {
    return env.hasEnvVars;
  },
}));

/** The cookie adapter that updateSession handed to Supabase. */
let cookies: CookieAdapter;

function request(path: string, cookieHeader?: string) {
  return new NextRequest(`http://localhost:3000${path}`, {
    headers: cookieHeader ? { cookie: cookieHeader } : {},
  });
}

const signedIn = { data: { claims: { sub: "user-1" } } };
const signedOut = { data: { claims: null } };

/** NextResponse.next() marks the response with this header. */
const isPassThrough = (response: Response) => response.headers.get("x-middleware-next") === "1";

beforeEach(() => {
  vi.clearAllMocks();
  env.hasEnvVars = true;
  createServerClient.mockImplementation(
    (_url: string, _key: string, options: { cookies: CookieAdapter }) => {
      cookies = options.cookies;
      return { auth: { getClaims } };
    },
  );
});

describe("updateSession", () => {
  it("lets every request through when Supabase env vars are not set", async () => {
    env.hasEnvVars = false;

    const response = await updateSession(request("/dashboard"));

    expect(isPassThrough(response)).toBe(true);
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it("lets a signed-in user through to a protected page", async () => {
    getClaims.mockResolvedValue(signedIn);

    const response = await updateSession(request("/dashboard"));

    expect(isPassThrough(response)).toBe(true);
    expect(response.headers.get("location")).toBeNull();
  });

  it.each(["/dashboard", "/contacts", "/protected"])(
    "redirects a signed-out user from %s to the login page",
    async (path) => {
      getClaims.mockResolvedValue(signedOut);

      const response = await updateSession(request(path));

      expect(response.status).toBe(307);
      expect(new URL(response.headers.get("location")!).pathname).toBe("/auth/login");
    },
  );

  it("treats a missing claims response as signed out", async () => {
    getClaims.mockResolvedValue({ data: null });

    const response = await updateSession(request("/dashboard"));

    expect(response.status).toBe(307);
  });

  it.each(["/", "/auth/login", "/auth/sign-up", "/auth/confirm"])(
    "lets a signed-out user through to public page %s",
    async (path) => {
      getClaims.mockResolvedValue(signedOut);

      const response = await updateSession(request(path));

      expect(isPassThrough(response)).toBe(true);
    },
  );

  it("gives Supabase the request's cookies", async () => {
    getClaims.mockResolvedValue(signedIn);

    await updateSession(request("/dashboard", "sb-token=abc; theme=dark"));

    expect(cookies.getAll()).toEqual([
      { name: "sb-token", value: "abc" },
      { name: "theme", value: "dark" },
    ]);
  });

  it("copies refreshed session cookies onto both the request and the response", async () => {
    const req = request("/dashboard", "sb-token=old");
    getClaims.mockImplementation(async () => {
      // Supabase refreshes the session while checking the claims.
      cookies.setAll([{ name: "sb-token", value: "new", options: { path: "/" } }]);
      return signedIn;
    });

    const response = await updateSession(req);

    expect(req.cookies.get("sb-token")?.value).toBe("new");
    expect(response.cookies.get("sb-token")?.value).toBe("new");
    expect(isPassThrough(response)).toBe(true);
  });
});
