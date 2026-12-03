-- Delete a client and its jobs as one transaction. Keep this as an invoker
-- function so the existing authenticated-user RLS policies remain in force.
create or replace function public.delete_client_with_jobs(target_client_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
begin
  if caller_id is null then
    raise exception using errcode = '42501', message = 'Authentication required.';
  end if;

  delete from public.jobs
  where client_id = target_client_id and user_id = caller_id;

  delete from public.clients
  where id = target_client_id and user_id = caller_id;

  if not found then
    raise exception using errcode = 'P0002', message = 'Client not found or access denied.';
  end if;
end;
$$;

revoke all on function public.delete_client_with_jobs(uuid) from public, anon;
grant execute on function public.delete_client_with_jobs(uuid) to authenticated;
