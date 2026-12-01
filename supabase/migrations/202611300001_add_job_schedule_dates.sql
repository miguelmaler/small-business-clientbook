alter table public.jobs
  add column if not exists started_at date,
  add column if not exists payment_due_at date;
