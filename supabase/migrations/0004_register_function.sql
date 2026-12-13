-- 0004_register_function: register one person for one event in a single transaction.
-- The event row is locked first, so two people can never take the last spot, and the same
-- email can never be added twice. Called only by the server (service-role key).
-- Returns jsonb: { status, spots_left }. status is one of
-- registered | duplicate | full | closed | past | not_found.

create or replace function public.register_for_event(p_event_id uuid, p_name text, p_email text)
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

  -- Check for a duplicate before "full", so someone already registered is told so, not "full".
  if exists (select 1 from public.registrations where event_id = p_event_id and email = v_email) then
    return jsonb_build_object('status', 'duplicate', 'spots_left', greatest(v_event.capacity - v_event.registered_count, 0));
  end if;

  if v_event.registered_count >= v_event.capacity then
    return jsonb_build_object('status', 'full', 'spots_left', 0);
  end if;

  insert into public.registrations (event_id, name, email) values (p_event_id, btrim(p_name), v_email);
  update public.events set registered_count = registered_count + 1 where id = p_event_id;

  return jsonb_build_object('status', 'registered', 'spots_left', v_event.capacity - v_event.registered_count - 1);
end;
$$;

-- Functions are executable by everyone by default. Only the server role may call this one.
revoke all on function public.register_for_event(uuid, text, text) from public, anon, authenticated;
grant execute on function public.register_for_event(uuid, text, text) to service_role;
