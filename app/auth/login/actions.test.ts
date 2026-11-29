import { beforeEach, describe, expect, it, vi } from "vitest";
import { RedirectError } from "@/test/supabase-query-mock";
import { signInAction } from "./actions";

const { signInWithPassword, redirect, revalidatePath } = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  redirect: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { signInWithPassword } }),
}));

vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/cache", () => ({ revalidatePath }));

function form(fields: Record<string, string | Blob>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const initialState = { error: null };

beforeEach(() => {
  vi.clearAllMocks();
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
    signInWithPassword.mockResolvedValue({ error: null });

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
});
