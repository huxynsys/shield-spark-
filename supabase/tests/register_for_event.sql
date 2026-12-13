\set ON_ERROR_STOP on
-- Runs in a throwaway local Postgres (npm run test:sql). Each check prints "ok: ..." or fails the run.

create function pg_temp.check_that(condition boolean, label text) returns void language plpgsql as $$
begin
  if condition is not true then raise exception 'FAIL: %', label; end if;
  raise notice 'ok: %', label;
end $$;

insert into public.events (id, title, category, description, starts_at, platform, registration_deadline, capacity) values
  ('00000000-0000-0000-0000-000000000001', 'Open event', 'ctf', 'An open event for tests.', now() + interval '10 days', 'Online', now() + interval '5 days', 2),
  ('00000000-0000-0000-0000-000000000002', 'Closed event', 'webinar', 'Deadline already passed.', now() + interval '10 days', 'Online', now() - interval '1 hour', 5),
  ('00000000-0000-0000-0000-000000000003', 'Past event', 'workshop', 'Already started.', now() - interval '1 day', 'Online', now() - interval '2 days', 5),
  ('00000000-0000-0000-0000-000000000004', 'One spot event', 'ctf', 'Only one spot.', now() + interval '10 days', 'Online', now() + interval '5 days', 1);

do $$
declare r jsonb; n int;
begin
  r := public.register_for_event('00000000-0000-0000-0000-0000000000ff', 'Asha Khan', 'asha@mail.com');
  perform pg_temp.check_that(r->>'status' = 'not_found', 'unknown event gives not_found');

  r := public.register_for_event('00000000-0000-0000-0000-000000000001', '  Asha Khan ', '  Asha@Mail.COM ');
  perform pg_temp.check_that(r->>'status' = 'registered' and (r->>'spots_left')::int = 1, 'first registration works and leaves 1 spot');
  perform pg_temp.check_that(
    (select email from public.registrations where event_id = '00000000-0000-0000-0000-000000000001') = 'asha@mail.com'
    and (select name from public.registrations where event_id = '00000000-0000-0000-0000-000000000001') = 'Asha Khan',
    'name is trimmed and email is lowercased when stored');

  r := public.register_for_event('00000000-0000-0000-0000-000000000001', 'Asha K', 'ASHA@mail.com');
  perform pg_temp.check_that(r->>'status' = 'duplicate', 'same email in another case is a duplicate');
  select registered_count into n from public.events where id = '00000000-0000-0000-0000-000000000001';
  perform pg_temp.check_that(n = 1, 'a duplicate does not change the count');

  r := public.register_for_event('00000000-0000-0000-0000-000000000001', 'Ben Roy', 'ben@mail.com');
  perform pg_temp.check_that(r->>'status' = 'registered' and (r->>'spots_left')::int = 0, 'second person takes the last spot');
  r := public.register_for_event('00000000-0000-0000-0000-000000000001', 'Cara Lee', 'cara@mail.com');
  perform pg_temp.check_that(r->>'status' = 'full', 'a full event refuses a new person');
  r := public.register_for_event('00000000-0000-0000-0000-000000000001', 'Asha Khan', 'asha@mail.com');
  perform pg_temp.check_that(r->>'status' = 'duplicate', 'someone already registered is told duplicate, not full');
  select count(*) into n from public.registrations where event_id = '00000000-0000-0000-0000-000000000001';
  perform pg_temp.check_that(n = 2, 'exactly 2 registrations exist for a capacity of 2');

  r := public.register_for_event('00000000-0000-0000-0000-000000000002', 'Dan Wu', 'dan@mail.com');
  perform pg_temp.check_that(r->>'status' = 'closed', 'registration after the deadline is closed');
  r := public.register_for_event('00000000-0000-0000-0000-000000000003', 'Eve Ng', 'eve@mail.com');
  perform pg_temp.check_that(r->>'status' = 'past', 'an event that already started is past');
  select count(*) into n from public.registrations where event_id in ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003');
  perform pg_temp.check_that(n = 0, 'closed and past events saved nothing');
end $$;

-- Privileges: the browser roles must not call the function or touch private tables.
do $$
begin
  set local role anon;
  begin
    perform public.register_for_event('00000000-0000-0000-0000-000000000004', 'Fay Oh', 'fay@mail.com');
    raise exception 'FAIL: anon can call register_for_event';
  exception when insufficient_privilege then
    raise notice 'ok: anon cannot call register_for_event';
  end;
  begin
    perform 1 from public.registrations limit 1;
    raise exception 'FAIL: anon can read registrations';
  exception when insufficient_privilege then
    raise notice 'ok: anon cannot read registrations';
  end;
  begin
    perform 1 from public.messages limit 1;
    raise exception 'FAIL: anon can read messages';
  exception when insufficient_privilege then
    raise notice 'ok: anon cannot read messages';
  end;
  begin
    insert into public.events (title, category, description, starts_at, platform, registration_deadline, capacity)
      values ('Sneaky event', 'ctf', 'Should not be allowed.', now() + interval '2 days', 'Online', now() + interval '1 day', 5);
    raise exception 'FAIL: anon can insert events';
  exception when insufficient_privilege then
    raise notice 'ok: anon cannot insert events';
  end;
  perform pg_temp.check_that((select count(*) from public.events) >= 4, 'anon can read events');
  reset role;

  set local role authenticated;
  begin
    perform public.register_for_event('00000000-0000-0000-0000-000000000004', 'Gus Pak', 'gus@mail.com');
    raise exception 'FAIL: authenticated can call register_for_event';
  exception when insufficient_privilege then
    raise notice 'ok: authenticated cannot call register_for_event';
  end;
  reset role;

  set local role service_role;
  perform pg_temp.check_that(public.register_for_event('00000000-0000-0000-0000-000000000004', 'Hana Li', 'hana@mail.com')->>'status' = 'registered',
    'service_role can call register_for_event');
  reset role;
end $$;
