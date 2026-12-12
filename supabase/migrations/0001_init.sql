-- 0001_init: core tables, indexes and Row Level Security.
-- Run in the Supabase SQL editor (or `supabase db push`). Safe to read before running.
-- Rule: the browser may only read events. Everything else goes through the server,
-- which uses the service-role key and bypasses RLS.

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 100),
  category text not null check (category in ('webinar', 'ctf', 'workshop')),
  description text not null check (char_length(description) between 10 and 2000),
  starts_at timestamptz not null,
  platform text not null check (char_length(platform) between 2 and 120),
  speaker text check (speaker is null or char_length(speaker) between 2 and 120),
  banner_url text check (banner_url is null or banner_url ~ '^https://'),
  registration_deadline timestamptz not null,
  capacity integer not null check (capacity between 1 and 10000),
  registered_count integer not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  check (registered_count >= 0 and registered_count <= capacity),
  check (registration_deadline <= starts_at)
);

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) <= 254 and email = lower(email)),
  created_at timestamptz not null default now(),
  unique (event_id, email)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('contact', 'collaboration')),
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) <= 254),
  organisation text check (organisation is null or char_length(organisation) <= 120),
  body text not null check (char_length(body) between 10 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index events_starts_at_idx on public.events (starts_at);
create index registrations_event_id_idx on public.registrations (event_id);
create index messages_created_at_idx on public.messages (created_at desc);

-- Row Level Security: on for every table.
alter table public.events enable row level security;
alter table public.registrations enable row level security;
alter table public.messages enable row level security;

-- The only public policy: anyone may read events.
create policy "Anyone can read events" on public.events
  for select to anon, authenticated using (true);

-- Defence in depth: remove table privileges the public roles must never have.
revoke insert, update, delete on public.events from anon, authenticated;
revoke all on public.registrations from anon, authenticated;
revoke all on public.messages from anon, authenticated;
