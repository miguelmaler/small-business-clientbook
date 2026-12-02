import { describe, expect, it } from "vitest";
import {
  DELETE_AFTER_LOCK_DAYS,
  getAccountAccess,
  getSignInDestination,
  isAccountLockedError,
} from "./billing";

const now = new Date("2026-11-28T12:00:00.000Z");

/** An auth user who signed up at `createdAt`, with optional app_metadata. */
function user(createdAt: string, appMetadata: Record<string, unknown> = { provider: "email" }) {
  return { created_at: createdAt, app_metadata: appMetadata };
}

describe("getAccountAccess", () => {
  it("reports a paid account as paid, even after its trial ended", () => {
    expect(
      getAccountAccess(
        user("2025-01-01T00:00:00.000Z", { provider: "email", paid_at: "2026-02-01T00:00:00+00:00" }),
        now,
      ),
    ).toEqual({ status: "paid", paidAt: new Date("2026-02-01T00:00:00.000Z") });
  });

  it("ends the trial 60 days after signup", () => {
    expect(getAccountAccess(user("2026-10-09T12:00:00.000Z"), now)).toEqual({
      status: "trialing",
      trialEndsAt: new Date("2026-12-08T12:00:00.000Z"),
      daysLeft: 10,
    });
  });

  it("rounds a partial day left in the trial up", () => {
    const access = getAccountAccess(user("2026-09-29T13:00:00.000Z"), now);

    expect(access).toMatchObject({ status: "trialing", daysLeft: 1 });
  });

  it("locks the account at the exact moment the trial ends", () => {
    const access = getAccountAccess(user("2026-09-29T12:00:00.000Z"), now);

    expect(access).toMatchObject({ status: "locked", daysUntilDeletion: DELETE_AFTER_LOCK_DAYS });
  });

  it("schedules deletion 90 days after the lock", () => {
    expect(getAccountAccess(user("2026-09-19T12:00:00.000Z"), now)).toEqual({
      status: "locked",
      lockedAt: new Date("2026-11-18T12:00:00.000Z"),
      deletionAt: new Date("2027-02-16T12:00:00.000Z"),
      daysUntilDeletion: 80,
    });
  });

  it("never reports negative days once deletion is overdue", () => {
    const access = getAccountAccess(user("2025-01-01T00:00:00.000Z"), now);

    expect(access).toMatchObject({ status: "locked", daysUntilDeletion: 0 });
  });

  it.each([
    ["missing app_metadata", undefined],
    ["a non-string paid_at", { paid_at: true }],
  ])("treats %s as unpaid", (_label, appMetadata) => {
    const access = getAccountAccess(
      { created_at: "2025-01-01T00:00:00.000Z", app_metadata: appMetadata as never },
      now,
    );

    expect(access.status).toBe("locked");
  });

  it("uses the current time by default", () => {
    const access = getAccountAccess(user("2999-01-01T00:00:00.000Z"));

    expect(access.status).toBe("trialing");
  });
});

describe("getSignInDestination", () => {
  it("sends a locked account to billing", () => {
    expect(getSignInDestination(user("2026-09-29T12:00:00.000Z"), now)).toBe("/billing");
  });

  it.each([
    ["a trialing account", user("2026-11-01T00:00:00.000Z")],
    ["a paid account", user("2025-01-01T00:00:00.000Z", { paid_at: "2026-02-01T00:00:00+00:00" })],
    ["a missing user", null],
  ])("sends %s to the dashboard", (_label, account) => {
    expect(getSignInDestination(account, now)).toBe("/dashboard");
  });
});

describe("isAccountLockedError", () => {
  it("recognises the database's account-locked error", () => {
    expect(isAccountLockedError({ code: "PT402", message: "Your free trial has ended." })).toBe(
      true,
    );
  });

  it.each([
    ["another Postgres error", { code: "23505" }],
    ["an error without a code", new Error("boom")],
    ["null", null],
    ["a string", "PT402"],
  ])("ignores %s", (_label, error) => {
    expect(isAccountLockedError(error)).toBe(false);
  });
});
