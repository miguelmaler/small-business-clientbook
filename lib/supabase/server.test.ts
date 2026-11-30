import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "./server";

type CookieOptions = {
  cookies: {
    getAll: () => unknown;
    setAll: (cookies: { name: string; value: string; options?: object }[]) => void;
  };
};

const { createServerClient, cookieStore } = vi.hoisted(() => ({
  createServerClient: vi.fn<(url: string, key: string, options: CookieOptions) => object>(
    () => ({}),
  ),
  cookieStore: { getAll: vi.fn(), set: vi.fn() },
}));

vi.mock("@supabase/ssr", () => ({ createServerClient }));
vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));

/** The cookie adapter that createClient handed to Supabase. */
function cookieAdapter() {
  return createServerClient.mock.calls.at(-1)![2].cookies;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "pk_test");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("createClient (server)", () => {
  it("creates a server client from the public Supabase env vars", async () => {
    const client = await createClient();

    expect(createServerClient).toHaveBeenCalledWith(
      "https://example.supabase.co",
      "pk_test",
      expect.objectContaining({ cookies: expect.any(Object) }),
    );
    expect(client).toBe(createServerClient.mock.results.at(-1)?.value);
  });

  it("reads cookies from the Next.js cookie store", async () => {
    const stored = [{ name: "sb-access-token", value: "abc" }];
    cookieStore.getAll.mockReturnValue(stored);

    await createClient();

    expect(cookieAdapter().getAll()).toBe(stored);
  });

  it("writes every cookie Supabase sets to the cookie store", async () => {
    await createClient();

    cookieAdapter().setAll([
      { name: "a", value: "1", options: { path: "/" } },
      { name: "b", value: "2", options: { httpOnly: true } },
    ]);

    expect(cookieStore.set).toHaveBeenCalledTimes(2);
    expect(cookieStore.set).toHaveBeenCalledWith("a", "1", { path: "/" });
    expect(cookieStore.set).toHaveBeenCalledWith("b", "2", { httpOnly: true });
  });

  it("ignores the error Next.js throws when a Server Component sets cookies", async () => {
    cookieStore.set.mockImplementation(() => {
      throw new Error("Cookies can only be modified in a Server Action or Route Handler.");
    });

    await createClient();

    expect(() => cookieAdapter().setAll([{ name: "a", value: "1" }])).not.toThrow();
  });
});
