-- =============================================================================
-- Lengthen the free trial from 60 to 90 days.
--
--   signup ──90 days──▶ locked (read-only) ──90 days──▶ deleted by pg_cron
--
-- 20261128000000_trial_lockout_billing.sql shipped with a 60-day trial by
-- mistake. This redefines the two functions that hold the trial length; the
-- triggers and the cron job call them by name, so nothing else changes.
-- Keep the 90/90 day numbers in sync with lib/billing.ts and schema.sql.
-- =============================================================================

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
        or u.created_at + interval '90 days' > now()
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

revoke all on function public.require_active_access() from public, anon, authenticated;


-- Deletes every unpaid account whose trial ended 90 or more days ago
-- (90 + 90 = 180 days after signup), with all of its data.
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
    and u.created_at + interval '90 days' + interval '90 days' <= now();

  delete from public.jobs    where user_id = any (expired);
  delete from public.clients where user_id = any (expired);
  -- Cascades to public.profiles.
  delete from auth.users     where id      = any (expired);

  return cardinality(expired);
end;
$$;

revoke all on function public.purge_expired_accounts() from public, anon, authenticated;
