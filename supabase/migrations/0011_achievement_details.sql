-- 0011_achievement_details: achievements can be a milestone (a number and a label, as before) or a
-- shield, award or certificate with details, who gave it, when, and a required picture.
-- Existing rows become milestones and keep working.
alter table public.achievements
  add column kind text not null default 'milestone' check (kind in ('milestone', 'shield', 'award', 'certificate')),
  add column details text check (details is null or char_length(details) between 2 and 500),
  add column issuer text check (issuer is null or char_length(issuer) between 2 and 120),
  add column received_on date,
  add column image_url text check (image_url is null or (image_url ~ '^https://' and char_length(image_url) <= 500));
alter table public.achievements alter column value drop not null;
alter table public.achievements add constraint achievements_kind_fields_check check (
  (kind = 'milestone' and value is not null)
  or (kind <> 'milestone' and details is not null and image_url is not null)
);
-- Public bucket for achievement pictures. Same rules as 0006: anyone can read by URL, only the server
-- (service-role key) can write, JPEG/PNG/WebP up to 700 KB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('achievement-images', 'achievement-images', true, 716800, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
