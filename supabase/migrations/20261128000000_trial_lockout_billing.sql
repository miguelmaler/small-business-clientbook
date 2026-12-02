-- =============================================================================
-- Free trial, lockout, one-time payment, and deletion of abandoned accounts.
--
-- No tables or columns are added. Everything is read from Supabase's own
-- auth.users row, which users cannot edit through the API:
--
--   auth.users.created_at                 when the trial started
--   auth.users.raw_app_meta_data.paid_at  when the user paid (absent = unpaid)
--
-- app_metadata (raw_app_meta_data) is writable only by trusted server-side
-- code, unlike user_metadata, which users can change themselves.
--
--   signup ──60 days──▶ locked (read-only) ──90 days──▶ deleted by pg_cron
--
-- Paying at any point before deletion unlocks the account for good.
-- Status is derived from the dates, never stored, so nothing has to run for an
-- account to become locked.
--
-- Accounts are judged by their real signup date, so existing accounts older
-- than 60 days are locked as soon as this runs, and any older than 150 days are
-- deleted by the first nightly purge.
--
-- Run once on an existing project. schema.sql has the same definitions for
-- fresh projects. Keep the 60/90 day numbers in sync with lib/billing.ts.
-- =============================================================================


-- 1. Read-only lock -------------------------------------------------------------
-- A locked user can still SELECT their clients and jobs (so they can export
-- them before deletion) but every INSERT, UPDATE and DELETE fails.
--
-- A trigger is used instead of extra RLS conditions because RLS fails silently:
-- a blocked UPDATE or DELETE just matches zero rows and reports success. The
-- trigger raises SQLSTATE PT402, which PostgREST turns into HTTP 402 Payment
-- Required with error.code = 'PT402', so the app can show the billing prompt.
--
-- auth.uid() is null for trusted callers (service_role, the SQL editor, the
-- purge job), and they are deliberately not subject to the lock.

create or replace function public.require_active_access()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    return null;
  end if;

  if not exists (
    select 1
    from auth.users u
    where u.id = caller
      and (
        coalesce(u.raw_app_meta_data, '{}'::jsonb) ? 'paid_at'
        or u.created_at + interval '60 days' > now()
      )
  ) then
    raise exception using
      errcode = 'PT402',
      message = 'Your free trial has ended. This account is read-only until payment is made.',
      hint    = 'Visit /billing to unlock your account.';
  end if;

  -- The return value of a statement-level trigger is ignored.
  return null;
end;
$$;

-- Triggers fire without EXECUTE, so nobody needs to call this directly.
revoke all on function public.require_active_access() from public, anon, authenticated;

-- Statement-level: one check per request instead of one per row.
create trigger clients_require_active_access
  before insert or update or delete on public.clients
  for each statement execute function public.require_active_access();

create trigger jobs_require_active_access
  before insert or update or delete on public.jobs
  for each statement execute function public.require_active_access();


-- 2. Simulated payment ------------------------------------------------------------
-- Stand-in for a real payment provider. Any signed-in user can mark their own
-- account paid; with Stripe, this logic would move to a webhook handler that
-- runs as service_role, and EXECUTE would be revoked from authenticated.
-- Idempotent: paying twice keeps the original paid_at.

create or replace function public.complete_simulated_payment()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  result timestamptz;
begin
  if caller is null then
    raise exception using errcode = '28000', message = 'You must be signed in to pay.';
  end if;

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
                          || jsonb_build_object('paid_at', now())
  where id = caller
    and not (coalesce(raw_app_meta_data, '{}'::jsonb) ? 'paid_at');

  select (u.raw_app_meta_data ->> 'paid_at')::timestamptz
  into result
  from auth.users u
  where u.id = caller;

  if result is null then
    raise exception using errcode = 'P0002', message = 'No account found for this user.';
  end if;

  return result;
end;
$$;

revoke all on function public.complete_simulated_payment() from public, anon;
grant execute on function public.complete_simulated_payment() to authenticated;


-- 3. Deleting abandoned accounts -----------------------------------------------------
-- Deletes every unpaid account whose trial ended 90 or more days ago
-- (60 + 90 = 150 days after signup), with all of its data. Returns how many
-- accounts were removed.
--
-- Jobs and clients are deleted explicitly, in that order, before the auth user.
-- jobs_client_id_fkey is ON DELETE RESTRICT, so relying on the cascade from
-- auth.users can fail if Postgres removes a client before its jobs.

create or replace function public.purge_expired_accounts()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  expired uuid[];
begin
  select coalesce(array_agg(u.id), '{}')
  into expired
  from auth.users u
  where not (coalesce(u.raw_app_meta_data, '{}'::jsonb) ? 'paid_at')
    and u.created_at + interval '60 days' + interval '90 days' <= now();

  delete from public.jobs    where user_id = any (expired);
  delete from public.clients where user_id = any (expired);
  -- Cascades to public.profiles.
  delete from auth.users     where id      = any (expired);

  return cardinality(expired);
end;
$$;

-- Only the scheduler (and the project owner in the SQL editor) may run this.
revoke all on function public.purge_expired_accounts() from public, anon, authenticated;


-- 4. Schedule the purge ---------------------------------------------------------------
-- Daily at 03:00 UTC. Scheduling a job with an existing name replaces it, so
-- re-running this is safe. On Supabase pg_cron can also be enabled from
-- Integrations > Cron in the dashboard.

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'purge-expired-accounts',
  '0 3 * * *',
  $$select public.purge_expired_accounts()$$
);
