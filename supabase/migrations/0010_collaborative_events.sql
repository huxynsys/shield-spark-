-- 0010_collaborative_events: events run with a partner organization, whose registration happens on the
-- partner's site. Such events name the partner and the https registration link, and have no capacity here.
alter table public.events
  add column is_collaborative boolean not null default false,
  add column partner_name text check (partner_name is null or char_length(partner_name) between 2 and 120),
  add column registration_url text check (registration_url is null or (registration_url ~ '^https://' and char_length(registration_url) <= 500));
alter table public.events alter column capacity drop not null;
alter table public.events add constraint events_collaboration_check check (
  (is_collaborative and partner_name is not null and registration_url is not null)
  or (not is_collaborative and partner_name is null and registration_url is null and capacity is not null)
);
-- Same as 0009, plus: a collaborative event never takes registrations on this site.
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
  if v_event.is_collaborative then
    return jsonb_build_object('status', 'external', 'spots_left', 0);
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
-- create or replace keeps the grants from 0009; they are repeated so this file is safe on its own.
revoke all on function public.register_for_event(uuid, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.register_for_event(uuid, text, text, text, text, text, text) to service_role;
