-- PRD §3. Proves R-02, R-03, DB-12: only open requests past expires_at become expired.
begin;
select plan(13);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000f101', 'fixture-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f102', 'fixture-other@pgtap.invalid');
update public.profiles set age_eligibility_confirmed = true;

-- The insert trigger sets expires_at to created_at plus 7 days.
insert into public.requests (id, requester_id, description, status, created_at) values
  ('00000000-0000-0000-0000-00000000f201', '00000000-0000-0000-0000-00000000f101', 'overdue open', 'open', now() - interval '8 days'),
  ('00000000-0000-0000-0000-00000000f202', '00000000-0000-0000-0000-00000000f101', 'current open', 'open', now()),
  ('00000000-0000-0000-0000-00000000f203', '00000000-0000-0000-0000-00000000f101', 'overdue claimed', 'claimed', now() - interval '8 days'),
  ('00000000-0000-0000-0000-00000000f204', '00000000-0000-0000-0000-00000000f101', 'overdue cancelled', 'cancelled', now() - interval '8 days'),
  ('00000000-0000-0000-0000-00000000f205', '00000000-0000-0000-0000-00000000f101', 'already expired', 'expired', now() - interval '8 days'),
  ('00000000-0000-0000-0000-00000000f206', '00000000-0000-0000-0000-00000000f102', 'expires this instant', 'open', now()),
  ('00000000-0000-0000-0000-00000000f207', '00000000-0000-0000-0000-00000000f102', 'a second overdue open', 'open', now() - interval '30 days');
update public.requests set expires_at = now()
 where id = '00000000-0000-0000-0000-00000000f206';

-- 1-2. Clients cannot execute it.
set local role anon;
select throws_ok(
  $$select public.expire_open_requests()$$,
  '42501', null,
  'anon cannot execute expire_open_requests'
);
reset role;
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f101","role":"authenticated"}';
select throws_ok(
  $$select public.expire_open_requests()$$,
  '42501', null,
  'authenticated cannot execute expire_open_requests'
);
-- 3. Nor can a requester set the status by hand (R-02 allows only cancelled).
select throws_ok(
  $$update public.requests set status = 'expired'
    where id = '00000000-0000-0000-0000-00000000f202'$$,
  '42501', null,
  'a requester cannot mark their own request expired'
);
reset role;

-- Other overdue rows may already exist locally, so count what should change.
create temp table expected as
  select count(*)::integer as n from public.requests
  where status = 'open' and expires_at < now();
grant select on expected to service_role;

-- 4-5. The service role can run it, and the result is the number of rows changed.
select ok(
  has_function_privilege('service_role', 'public.expire_open_requests()', 'EXECUTE'),
  'service_role can execute expire_open_requests'
);
set local role service_role;
select is(
  public.expire_open_requests(),
  (select n from expected),
  'it returns the number of rows it changed'
);
reset role;

-- 6-11. Only overdue open rows moved.
select is(
  (select status::text from public.requests where id = '00000000-0000-0000-0000-00000000f201'),
  'expired', 'an overdue open request becomes expired'
);
select is(
  (select status::text from public.requests where id = '00000000-0000-0000-0000-00000000f207'),
  'expired', 'every overdue open request is covered'
);
select is(
  (select status::text from public.requests where id = '00000000-0000-0000-0000-00000000f202'),
  'open', 'an open request with a future expiry stays open'
);
select is(
  (select status::text from public.requests where id = '00000000-0000-0000-0000-00000000f206'),
  'open', 'a request expiring at this instant is not yet past'
);
select is(
  (select status::text from public.requests where id = '00000000-0000-0000-0000-00000000f203'),
  'claimed', 'an overdue claimed request stays claimed'
);
select is(
  (select array_agg(status::text order by id) from public.requests
    where id in ('00000000-0000-0000-0000-00000000f204', '00000000-0000-0000-0000-00000000f205')),
  array['cancelled', 'expired'], 'cancelled and expired requests are left as they are'
);

-- 12-13. A second run does nothing.
set local role service_role;
select is(public.expire_open_requests(), 0, 'a second run changes nothing');
reset role;
select is(
  (select count(*) from public.requests where status = 'open' and expires_at < now()),
  0::bigint, 'no overdue open request remains'
);

select * from finish();
rollback;
