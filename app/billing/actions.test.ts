import { beforeEach, describe, expect, it, vi } from "vitest";
import { RedirectError } from "@/test/supabase-query-mock";
import { payAction } from "./actions";

const { getClaims, refreshSession, rpc, redirect, revalidatePath } = vi.hoisted(() => ({
  getClaims: vi.fn(),
  refreshSession: vi.fn(),
  rpc: vi.fn(),
  redirect: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims, refreshSession }, rpc }),
}));

vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/cache", () => ({ revalidatePath }));

beforeEach(() => {
  vi.clearAllMocks();
  redirect.mockImplementation((url: string) => {
    throw new RedirectError(url);
  });
  getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } } });
});

describe("payAction", () => {
  it("sends a signed-out caller to the login page without charging", async () => {
    getClaims.mockResolvedValue({ data: { claims: null } });

    await expect(payAction()).rejects.toEqual(new RedirectError("/auth/login"));
    expect(rpc).not.toHaveBeenCalled();
  });

  it("treats a missing claims response as signed out", async () => {
    getClaims.mockResolvedValue({ data: null });

    await expect(payAction()).rejects.toEqual(new RedirectError("/auth/login"));
    expect(rpc).not.toHaveBeenCalled();
  });

  it("returns a friendly error when the payment fails", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0002", message: "No profile" } });

    await expect(payAction()).resolves.toEqual({
      error: "We couldn't process your payment. Please try again.",
    });
    expect(redirect).not.toHaveBeenCalled();
    expect(refreshSession).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("records the payment, refreshes the session and layout, and returns to the dashboard", async () => {
    rpc.mockResolvedValue({ data: "2026-11-28T12:00:00.000Z", error: null });

    await expect(payAction()).rejects.toEqual(new RedirectError("/dashboard"));

    expect(rpc).toHaveBeenCalledWith("complete_simulated_payment");
    expect(refreshSession).toHaveBeenCalled();
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });
});
