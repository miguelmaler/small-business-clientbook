import { afterEach, describe, expect, it, vi } from "vitest";
import { createClient } from "./client";

const { createBrowserClient } = vi.hoisted(() => ({
  createBrowserClient: vi.fn(() => ({ from: vi.fn() })),
}));

vi.mock("@supabase/ssr", () => ({ createBrowserClient }));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("createClient (browser)", () => {
  it("creates a browser client from the public Supabase env vars", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "pk_test");

    const client = createClient();

    expect(createBrowserClient).toHaveBeenCalledWith("https://example.supabase.co", "pk_test");
    expect(client).toBe(createBrowserClient.mock.results.at(-1)?.value);
  });
});
