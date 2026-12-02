// Free trial and lockout rules. The database enforces them (see section 7 of
// schema.sql); this module only describes an account's state for the UI.
// Keep these numbers in sync with the intervals in schema.sql.
//
// Nothing is stored in our own tables: the trial starts at the auth user's
// created_at, and payment is recorded as app_metadata.paid_at.

import type { User } from "@supabase/supabase-js";

export const TRIAL_DAYS = 60;
export const DELETE_AFTER_LOCK_DAYS = 90;

/** SQLSTATE the database raises when a locked account tries to write. */
export const ACCOUNT_LOCKED_ERROR_CODE = "PT402";

const DAY_MS = 24 * 60 * 60 * 1000;

export type AccountAccess =
  | { status: "paid"; paidAt: Date }
  | { status: "trialing"; trialEndsAt: Date; daysLeft: number }
  | { status: "locked"; lockedAt: Date; deletionAt: Date; daysUntilDeletion: number };

/** Whole days from `now` until `date`, rounded up and never negative. */
function daysUntil(date: Date, now: Date): number {
  return Math.max(0, Math.ceil((date.getTime() - now.getTime()) / DAY_MS));
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/**
 * Pass the user from supabase.auth.getUser(), not the JWT claims: claims are
 * only refreshed with the session, so they can show a stale paid_at.
 */
export function getAccountAccess(
  user: Pick<User, "created_at" | "app_metadata">,
  now: Date = new Date(),
): AccountAccess {
  const paidAt = user.app_metadata?.paid_at;
  if (typeof paidAt === "string") {
    return { status: "paid", paidAt: new Date(paidAt) };
  }

  const trialEndsAt = addDays(new Date(user.created_at), TRIAL_DAYS);

  // Matches the database check `created_at + interval '60 days' > now()`.
  if (trialEndsAt.getTime() > now.getTime()) {
    return { status: "trialing", trialEndsAt, daysLeft: daysUntil(trialEndsAt, now) };
  }

  const deletionAt = addDays(trialEndsAt, DELETE_AFTER_LOCK_DAYS);
  return {
    status: "locked",
    lockedAt: trialEndsAt,
    deletionAt,
    daysUntilDeletion: daysUntil(deletionAt, now),
  };
}

/**
 * Where to send someone who just signed in. This is only a nudge: locked users
 * can still leave /billing to view their data, and the database blocks writes.
 */
export function getSignInDestination(
  user: Pick<User, "created_at" | "app_metadata"> | null | undefined,
  now: Date = new Date(),
): "/billing" | "/dashboard" {
  return user && getAccountAccess(user, now).status === "locked" ? "/billing" : "/dashboard";
}

/** True when a Supabase error means the account is locked and must pay. */
export function isAccountLockedError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === ACCOUNT_LOCKED_ERROR_CODE
  );
}
