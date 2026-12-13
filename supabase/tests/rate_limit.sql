\set ON_ERROR_STOP on
create function pg_temp.check_that(condition boolean, label text) returns void language plpgsql as $$
begin
  if condition is not true then raise exception 'FAIL: %', label; end if;
  raise notice 'ok: %', label;
end $$;

do $$
declare a boolean; b boolean; c boolean; d boolean;
begin
  a := public.rate_limit_hit('t:one', 3, 60);
  b := public.rate_limit_hit('t:one', 3, 60);
  c := public.rate_limit_hit('t:one', 3, 60);
  d := public.rate_limit_hit('t:one', 3, 60);
  perform pg_temp.check_that(a and b and c and not d, 'three hits are allowed and the fourth is refused');
  perform pg_temp.check_that(public.rate_limit_hit('t:other', 3, 60), 'a different key has its own count');
  perform pg_temp.check_that(not public.rate_limit_hit('t:one', 3, 60), 'the first key stays refused inside its window');

  update public.rate_limits set window_start = now() - interval '2 minutes' where key = 't:one';
  perform pg_temp.check_that(public.rate_limit_hit('t:one', 3, 60), 'a finished window starts over');
  perform pg_temp.check_that((select hits from public.rate_limits where key = 't:one') = 1, 'the restarted window counts from 1');

  begin
    perform public.rate_limit_hit('t:bad', 0, 60);
    raise exception 'FAIL: a limit of 0 was accepted';
  exception when raise_exception then
    perform pg_temp.check_that(sqlerrm = 'invalid rate limit settings', 'a limit of 0 is rejected');
  end;
  begin
    perform public.rate_limit_hit('t:bad', 5, 0);
    raise exception 'FAIL: a window of 0 was accepted';
  exception when raise_exception then
    perform pg_temp.check_that(sqlerrm = 'invalid rate limit settings', 'a window of 0 is rejected');
  end;
end $$;

do $$
begin
  set local role anon;
  begin
    perform public.rate_limit_hit('t:anon', 5, 60);
    raise exception 'FAIL: anon can call rate_limit_hit';
  exception when insufficient_privilege then
    raise notice 'ok: anon cannot call rate_limit_hit';
  end;
  begin
    perform 1 from public.rate_limits limit 1;
    raise exception 'FAIL: anon can read rate_limits';
  exception when insufficient_privilege then
    raise notice 'ok: anon cannot read rate_limits';
  end;
  reset role;
  set local role authenticated;
  begin
    perform public.rate_limit_hit('t:auth', 5, 60);
    raise exception 'FAIL: authenticated can call rate_limit_hit';
  exception when insufficient_privilege then
    raise notice 'ok: authenticated cannot call rate_limit_hit';
  end;
  reset role;
  set local role service_role;
  perform pg_temp.check_that(public.rate_limit_hit('t:server', 5, 60), 'service_role can call rate_limit_hit');
  reset role;
end $$;
