-- 0003_grants: explicit privileges for the Data API roles.
-- Supabase no longer grants new public tables to anon, authenticated and service_role automatically,
-- so without this every request fails with "permission denied for table" (error 42501).
-- Least privilege: the browser roles may only read the public tables; only the server role can write.
-- Row Level Security from 0001 and 0002 still applies on top of these grants.
-- Add a grant like these to every future migration that creates a table or function.

grant usage on schema public to anon, authenticated, service_role;

-- Public read-only tables.
grant select on public.events to anon, authenticated;
grant select on public.team_members to anon, authenticated;
grant select on public.achievements to anon, authenticated;
grant select on public.site_settings to anon, authenticated;

-- The server (service-role key) reads and writes everything, including the private tables.
grant all on public.events to service_role;
grant all on public.registrations to service_role;
grant all on public.messages to service_role;
grant all on public.team_members to service_role;
grant all on public.achievements to service_role;
grant all on public.site_settings to service_role;
