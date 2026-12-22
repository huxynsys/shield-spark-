-- 0008_admin_audit_log: who did what in the admin area, and when.
-- Rows hold the admin's user ID, never an email, password, token or raw IP. Failed sign-ins have no
-- admin ID; they keep only a hash of the visitor's IP (the same hash as the rate limit) for investigation.
-- Entries are kept for 6 months: purge_admin_audit_log() deletes older rows, called by the daily job.
-- Only the server (service-role key) can read or write this table. No public policy exists.
create table public.admin_audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  admin_id uuid,
  action text not null check (action in ('sign_in', 'sign_in_failed', 'sign_out', 'create', 'update', 'delete', 'export')),
  target_type text check (target_type in ('event', 'team_member', 'achievement', 'settings', 'message', 'registrations')),
  target_id text check (char_length(target_id) <= 100),
  ip_hash text check (char_length(ip_hash) <= 64),
  -- A sign-in failure has no admin; every other action does.
  constraint admin_audit_actor check ((action = 'sign_in_failed') = (admin_id is null))
);
create index admin_audit_log_at_idx on public.admin_audit_log (at desc);
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;
grant all on public.admin_audit_log to service_role;

create or replace function public.purge_admin_audit_log()
returns integer
language sql
security invoker
set search_path = ''
as $$
  with gone as (delete from public.admin_audit_log where at < now() - interval '6 months' returning 1)
  select count(*)::integer from gone;
$$;
revoke all on function public.purge_admin_audit_log() from public, anon, authenticated;
grant execute on function public.purge_admin_audit_log() to service_role;
