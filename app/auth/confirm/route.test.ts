import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RedirectError } from "@/test/supabase-query-mock";
import { GET } from "./route";

const { exchangeCodeForSession, verifyOtp, redirect } = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  verifyOtp: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { exchangeCodeForSession, verifyOtp } }),
}));

vi.mock("next/navigation", () => ({ redirect }));

function request(query: string) {
  return { url: `http://localhost:3000/auth/confirm${query}` } as NextRequest;
}

/** Run GET and return the URL it redirected to. */
async function redirectedTo(query: string) {
  await expect(GET(request(query))).rejects.toBeInstanceOf(RedirectError);
  return redirect.mock.calls.at(-1)?.[0];
}

beforeEach(() => {
  vi.clearAllMocks();
  redirect.mockImplementation((url: string) => {
    throw new RedirectError(url);
  });
});

describe("GET /auth/confirm with a PKCE code", () => {
  it("exchanges the code and redirects to `next`", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });

    expect(await redirectedTo("?code=abc&next=/dashboard")).toBe("/dashboard");
    expect(exchangeCodeForSession).toHaveBeenCalledWith("abc");
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("redirects to / when `next` is missing", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    expect(await redirectedTo("?code=abc")).toBe("/");
  });

  it("redirects to the error page when the exchange fails", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: { message: "Code expired" } });
    expect(await redirectedTo("?code=abc")).toBe("/auth/error?error=Code expired");
  });
});

describe("GET /auth/confirm with a token hash", () => {
  it("verifies the OTP and redirects to `next`", async () => {
    verifyOtp.mockResolvedValue({ error: null });

    expect(await redirectedTo("?token_hash=hash123&type=email&next=/dashboard")).toBe(
      "/dashboard",
    );
    expect(verifyOtp).toHaveBeenCalledWith({ type: "email", token_hash: "hash123" });
  });

  it("redirects to / when `next` is missing", async () => {
    verifyOtp.mockResolvedValue({ error: null });
    expect(await redirectedTo("?token_hash=hash123&type=signup")).toBe("/");
  });

  it("redirects to the error page when verification fails", async () => {
    verifyOtp.mockResolvedValue({ error: { message: "Token has expired" } });
    expect(await redirectedTo("?token_hash=hash123&type=email")).toBe(
      "/auth/error?error=Token has expired",
    );
  });
});

describe("GET /auth/confirm without a code or token", () => {
  it.each([
    ["no parameters", ""],
    ["a token hash but no type", "?token_hash=hash123"],
    ["a type but no token hash", "?type=email"],
  ])("redirects to the error page given %s", async (_label, query) => {
    expect(await redirectedTo(query)).toBe("/auth/error?error=No token hash or type");
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
    expect(verifyOtp).not.toHaveBeenCalled();
  });
});
