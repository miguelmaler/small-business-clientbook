import { vi } from "vitest";

type QueryResult = { data: unknown; error: unknown };

/**
 * A fake Supabase query builder. Every chain method (select, eq, order, ...)
 * returns the same builder so calls can be asserted, and the builder resolves
 * to `result` whether it is awaited directly or ended with single() or
 * maybeSingle().
 */
export function mockQuery(result: QueryResult) {
  const query = {
    select: vi.fn(() => query),
    insert: vi.fn(() => query),
    update: vi.fn(() => query),
    delete: vi.fn(() => query),
    eq: vi.fn(() => query),
    order: vi.fn(() => query),
    single: vi.fn(() => Promise.resolve(result)),
    maybeSingle: vi.fn(() => Promise.resolve(result)),
    then: (
      onFulfilled: (value: QueryResult) => unknown,
      onRejected?: (reason: unknown) => unknown,
    ) => Promise.resolve(result).then(onFulfilled, onRejected),
  };
  return query;
}

/** Stand-in for next/navigation's redirect(), which throws to stop rendering. */
export class RedirectError extends Error {
  constructor(public url: string) {
    super(`NEXT_REDIRECT ${url}`);
  }
}
