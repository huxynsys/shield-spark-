-- 0009_registration_details: more about each person who registers, an optional CNIC per event,
-- and a 700 KB image limit. Earlier registrations keep blank values for the new columns.
alter table public.events add column collect_cnic boolean not null default false;
alter table public.registrations
  add column linkedin_url text check (linkedin_url is null or (linkedin_url ~ '^https://' and char_length(linkedin_url) <= 200)),
  add column participant_type text check (participant_type is null or participant_type in ('student', 'professional')),
  add column organisation text check (organisation is null or char_length(organisation) between 2 and 120),
  add column cnic text check (cnic is null or cnic ~ '^[0-9]{5}-[0-9]{7}-[0-9]$');
-- The function gains parameters, so the old three-argument version is removed first.
drop function if exists public.register_for_event(uuid, text, text);
-- Same rules as 0004, plus: an event that asks for a CNIC refuses a registration without one,
-- and an event that does not ask stores no CNIC at all.
create or replace function public.register_for_event(
  p_event_id uuid,
  p_name text,
  p_email text,
  p_linkedin_url text,
  p_participant_type text,
  p_organisation text,
  p_cnic text
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_event public.events%rowtype;
  v_email text := lower(btrim(p_email));
begin
  select * into v_event from public.events where id = p_event_id for update;
  if not found then
    return jsonb_build_object('status', 'not_found', 'spots_left', 0);
  end if;
  if v_event.starts_at <= now() then
    return jsonb_build_object('status', 'past', 'spots_left', greatest(v_event.capacity - v_event.registered_count, 0));
  end if;
  if v_event.registration_deadline <= now() then
    return jsonb_build_object('status', 'closed', 'spots_left', greatest(v_event.capacity - v_event.registered_count, 0));
  end if;
  if v_event.collect_cnic and p_cnic is null then
    return jsonb_build_object('status', 'cnic_required', 'spots_left', greatest(v_event.capacity - v_event.registered_count, 0));
  end if;
  -- Check for a duplicate before "full", so someone already registered is told so, not "full".
  if exists (select 1 from public.registrations where event_id = p_event_id and email = v_email) then
    return jsonb_build_object('status', 'duplicate', 'spots_left', greatest(v_event.capacity - v_event.registered_count, 0));
  end if;
  if v_event.registered_count >= v_event.capacity then
    return jsonb_build_object('status', 'full', 'spots_left', 0);
  end if;
  insert into public.registrations (event_id, name, email, linkedin_url, participant_type, organisation, cnic)
  values (
    p_event_id, btrim(p_name), v_email, btrim(p_linkedin_url), p_participant_type, btrim(p_organisation),
    case when v_event.collect_cnic then p_cnic end
  );
  update public.events set registered_count = registered_count + 1 where id = p_event_id;
  return jsonb_build_object('status', 'registered', 'spots_left', v_event.capacity - v_event.registered_count - 1);
end;
$$;
revoke all on function public.register_for_event(uuid, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.register_for_event(uuid, text, text, text, text, text, text) to service_role;
-- Images may now be up to 700 KB (716800 bytes). The server checks the same limit first.
update storage.buckets set file_size_limit = 716800 where id in ('event-banners', 'team-photos');
