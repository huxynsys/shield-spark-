-- Stand-ins for what Supabase provides, so the migrations can run in a plain local Postgres.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid());
