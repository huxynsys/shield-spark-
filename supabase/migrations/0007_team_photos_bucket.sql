-- 0007_team_photos_bucket: public Storage bucket for team photos. Same rules as 0006:
-- anyone can read by URL, only the server (service-role key) can write, JPEG/PNG/WebP up to 500 KB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-photos', 'team-photos', true, 512000, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
