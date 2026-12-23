#!/usr/bin/env bash
# Runs every migration and the SQL tests in a throwaway local Postgres (needs Docker).
# It never touches your Supabase project. First run downloads the postgres image (about 90 MB).
set -euo pipefail
cd "$(dirname "$0")/.."

NAME=shieldspark-sqltest
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; }
trap cleanup EXIT
cleanup

docker run -d --name "$NAME" -e POSTGRES_PASSWORD=local-only postgres:16-alpine >/dev/null
for _ in $(seq 1 60); do
  [ "$(docker logs "$NAME" 2>&1 | grep -c 'ready to accept connections')" -ge 2 ] && break
  sleep 1
done
sql() { docker exec -i "$NAME" psql -U postgres -v ON_ERROR_STOP=1 -q "$@"; }

sql < supabase/tests/00_setup.sql
for file in supabase/migrations/*.sql; do sql < "$file"; done
echo "migrations applied: $(ls supabase/migrations/*.sql | wc -l)"

out=$(sql < supabase/tests/register_for_event.sql 2>&1) || { echo "$out" | grep -E "FAIL|ERROR" ; exit 1; }
echo "$out" | grep -c "ok:" | xargs -I{} echo "registration checks passed: {}"
out=$(sql < supabase/tests/rate_limit.sql 2>&1) || { echo "$out" | grep -E "FAIL|ERROR" ; exit 1; }
echo "$out" | grep -c "ok:" | xargs -I{} echo "rate limit checks passed: {}"
out=$(sql < supabase/tests/admin_audit_log.sql 2>&1) || { echo "$out" | grep -E "FAIL|ERROR" ; exit 1; }
echo "$out" | grep -c "ok:" | xargs -I{} echo "audit log checks passed: {}"

# Concurrency: many people at once for a few spots, and one person many times at once.
sql -c "insert into public.events (id,title,category,description,starts_at,platform,registration_deadline,capacity)
        values ('00000000-0000-0000-0000-0000000000a1','Race event','ctf','Concurrency test event.',now()+interval '9 days','Online',now()+interval '4 days',3),
               ('00000000-0000-0000-0000-0000000000a2','Twin event','ctf','Concurrency test event.',now()+interval '9 days','Online',now()+interval '4 days',20)"
for i in $(seq 1 12); do
  sql -tA -c "select public.register_for_event('00000000-0000-0000-0000-0000000000a1','Person $i','p$i@mail.com', 'https://linkedin.com/in/x', 'student', 'FAST', null)" >/dev/null &
done
for _ in $(seq 1 8); do
  sql -tA -c "select public.register_for_event('00000000-0000-0000-0000-0000000000a2','Same Person','same@mail.com', 'https://linkedin.com/in/x', 'student', 'FAST', null)" >/dev/null &
done
for i in $(seq 1 20); do
  sql -tA -c "select public.rate_limit_hit('race:key', 5, 60)" > "/tmp/rl-$NAME-$i.out" &
done
wait
allowed=$(cat /tmp/rl-$NAME-*.out | grep -c '^t$' || true)
rm -f /tmp/rl-$NAME-*.out
[ "$allowed" = "5" ] || { echo "FAIL: 20 parallel hits with a limit of 5 allowed $allowed"; exit 1; }
echo "rate limit race ok: 20 parallel hits, limit 5 -> $allowed allowed"
race=$(sql -tA -c "select registered_count || '/' || (select count(*) from public.registrations where event_id=e.id) from public.events e where id='00000000-0000-0000-0000-0000000000a1'")
twin=$(sql -tA -c "select registered_count || '/' || (select count(*) from public.registrations where event_id=e.id) from public.events e where id='00000000-0000-0000-0000-0000000000a2'")
[ "$race" = "3/3" ] || { echo "FAIL: 12 people for 3 spots gave count/rows $race"; exit 1; }
[ "$twin" = "1/1" ] || { echo "FAIL: 8 attempts by one email gave count/rows $twin"; exit 1; }
echo "concurrency ok: 12 people for 3 spots -> $race; 8 attempts by one email -> $twin"
echo "ALL SQL CHECKS PASSED"
