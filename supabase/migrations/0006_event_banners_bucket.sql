-- 0006_event_banners_bucket: public Storage bucket for event banners.
-- Public means anyone can read a banner by its URL. Nobody but the server (service-role key) can write:
-- no storage policies are added, so Row Level Security refuses every browser upload.
-- The limits repeat the server checks (JPEG, PNG or WebP, up to 500 KB) as a second line of defence.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-banners', 'event-banners', true, 512000, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
