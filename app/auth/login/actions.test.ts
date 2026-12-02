import { beforeEach, describe, expect, it, vi } from "vitest";
import { RedirectError } from "@/test/supabase-query-mock";
import { signInAction } from "./actions";

const { signInWithPassword, getAuthenticatorAssuranceLevel, redirect, revalidatePath } = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  getAuthenticatorAssuranceLevel: vi.fn(),
  redirect: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      signInWithPassword,
      mfa: { getAuthenticatorAssuranceLevel },
    },
  }),
}));

vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/cache", () => ({ revalidatePath }));

function form(fields: Record<string, string | Blob>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const initialState = { error: null };

const DAY_MS = 24 * 60 * 60 * 1000;

/** A successful sign-in by a user who signed up `days` days ago. */
function signedUpDaysAgo(days: number, appMetadata: Record<string, unknown> = {}) {
  return {
    data: {
      user: {
        created_at: new Date(Date.now() - days * DAY_MS).toISOString(),
        app_metadata: appMetadata,
      },
    },
    error: null,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  getAuthenticatorAssuranceLevel.mockResolvedValue({
    data: { currentLevel: "aal1", nextLevel: "aal1" },
  });
  redirect.mockImplementation((url: string) => {
    throw new RedirectError(url);
  });
});

describe("signInAction", () => {
  it.each([
    ["no fields", {}],
    ["a missing password", { email: "jane@example.com" }],
    ["a missing email", { password: "secret123" }],
    ["a blank email", { email: "", password: "secret123" }],
    ["a blank password", { email: "jane@example.com", password: "" }],
    ["a file instead of text", { email: new Blob(["x"]), password: "secret123" }],
  ])("asks for both fields given %s", async (_label, fields) => {
    await expect(signInAction(initialState, form(fields))).resolves.toEqual({
      error: "Enter your email address and password.",
    });
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("returns the Supabase error message when sign in fails", async () => {
    signInWithPassword.mockResolvedValue({ error: { message: "Invalid login credentials" } });

    await expect(
      signInAction(initialState, form({ email: "jane@example.com", password: "wrong" })),
    ).resolves.toEqual({ error: "Invalid login credentials" });
    expect(redirect).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("signs in, refreshes the layout, and redirects to the dashboard", async () => {
    signInWithPassword.mockResolvedValue(signedUpDaysAgo(1));

    await expect(
      signInAction(initialState, form({ email: "jane@example.com", password: "secret123" })),
    ).rejects.toEqual(new RedirectError("/dashboard"));

    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "jane@example.com",
      password: "secret123",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(redirect).toHaveBeenCalledWith("/dashboard");
  });

  it("sends a locked user to billing", async () => {
    signInWithPassword.mockResolvedValue(signedUpDaysAgo(61));

    await expect(
      signInAction(initialState, form({ email: "jane@example.com", password: "secret123" })),
    ).rejects.toEqual(new RedirectError("/billing"));

    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("sends a paid user to the dashboard after their trial ends", async () => {
    signInWithPassword.mockResolvedValue(
      signedUpDaysAgo(61, { paid_at: new Date().toISOString() }),
    );

    await expect(
      signInAction(initialState, form({ email: "jane@example.com", password: "secret123" })),
    ).rejects.toEqual(new RedirectError("/dashboard"));
  });

  it("sends users who need a second factor to MFA verification, even when locked", async () => {
    signInWithPassword.mockResolvedValue(signedUpDaysAgo(61));
    getAuthenticatorAssuranceLevel.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
    });

    await expect(
      signInAction(initialState, form({ email: "jane@example.com", password: "secret123" })),
    ).rejects.toEqual(new RedirectError("/auth/mfa"));

    expect(revalidatePath).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith("/auth/mfa");
  });
});
