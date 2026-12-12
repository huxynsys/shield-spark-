-- 0002_site_content: team members, achievements and site settings (all edited by admins).
-- Same rule as 0001: the browser may only read. Writes go through the server (service-role key).

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  role text not null check (char_length(role) between 2 and 80),
  skills text check (skills is null or char_length(skills) between 2 and 300),
  linkedin_url text check (linkedin_url is null or (char_length(linkedin_url) <= 500 and linkedin_url ~ '^https://')),
  photo_url text check (photo_url is null or (char_length(photo_url) <= 500 and photo_url ~ '^https://')),
  sort_order integer not null default 0 check (sort_order between 0 and 1000),
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(label) between 2 and 80),
  value text not null check (char_length(value) between 1 and 40),
  sort_order integer not null default 0 check (sort_order between 0 and 1000),
  created_at timestamptz not null default now()
);

-- One row per setting. Only these keys exist; every link must be https.
create table public.site_settings (
  key text primary key check (key in ('contact_email', 'linkedin_url', 'instagram_url', 'whatsapp_url')),
  value text not null check (char_length(value) between 3 and 500),
  updated_at timestamptz not null default now(),
  check (key = 'contact_email' or value ~ '^https://')
);

create index team_members_order_idx on public.team_members (sort_order, name);
create index achievements_order_idx on public.achievements (sort_order, label);

alter table public.team_members enable row level security;
alter table public.achievements enable row level security;
alter table public.site_settings enable row level security;

-- Public policies: read only. Unpublished team members stay hidden.
create policy "Anyone can read published team members" on public.team_members
  for select to anon, authenticated using (published);
create policy "Anyone can read achievements" on public.achievements
  for select to anon, authenticated using (true);
create policy "Anyone can read site settings" on public.site_settings
  for select to anon, authenticated using (true);

revoke insert, update, delete on public.team_members from anon, authenticated;
revoke insert, update, delete on public.achievements from anon, authenticated;
revoke insert, update, delete on public.site_settings from anon, authenticated;
