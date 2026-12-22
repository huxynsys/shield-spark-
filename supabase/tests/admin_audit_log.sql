\set ON_ERROR_STOP on
create function pg_temp.check_that(condition boolean, label text) returns void language plpgsql as $$
begin
  if condition is not true then raise exception 'FAIL: %', label; end if;
  raise notice 'ok: %', label;
end $$;
do $$
declare admin uuid := gen_random_uuid(); removed integer;
begin
  insert into public.admin_audit_log (admin_id, action, target_type, target_id) values (admin, 'create', 'event', 'e1');
  insert into public.admin_audit_log (action, ip_hash) values ('sign_in_failed', 'abc');
  perform pg_temp.check_that((select count(*) from public.admin_audit_log) = 2, 'an admin action and a failed sign-in are recorded');
  begin
    insert into public.admin_audit_log (action) values ('create');
    raise exception 'FAIL: an action without an admin was accepted';
  exception when check_violation then perform pg_temp.check_that(true, 'an admin action must name the admin');
  end;
  begin
    insert into public.admin_audit_log (admin_id, action) values (admin, 'sign_in_failed');
    raise exception 'FAIL: a failed sign-in with an admin ID was accepted';
  exception when check_violation then perform pg_temp.check_that(true, 'a failed sign-in carries no admin ID');
  end;
  begin
    insert into public.admin_audit_log (admin_id, action) values (admin, 'drop_table');
    raise exception 'FAIL: an unknown action was accepted';
  exception when check_violation then perform pg_temp.check_that(true, 'only known actions are accepted');
  end;
  insert into public.admin_audit_log (at, admin_id, action) values (now() - interval '7 months', admin, 'sign_in');
  insert into public.admin_audit_log (at, admin_id, action) values (now() - interval '5 months', admin, 'sign_in');
  removed := public.purge_admin_audit_log();
  perform pg_temp.check_that(removed = 1, 'the purge removes only entries older than 6 months');
  perform pg_temp.check_that((select count(*) from public.admin_audit_log) = 3, 'newer entries stay');
end $$;
-- The public keys can neither read nor write the log, nor run the purge.
set role anon;
do $$
begin
  begin
    perform 1 from public.admin_audit_log limit 1;
    raise exception 'FAIL: anon could read the audit log';
  exception when insufficient_privilege then raise notice 'ok: anon cannot read the audit log';
  end;
  begin
    perform public.purge_admin_audit_log();
    raise exception 'FAIL: anon could run the purge';
  exception when insufficient_privilege then raise notice 'ok: anon cannot run the purge';
  end;
end $$;
reset role;
