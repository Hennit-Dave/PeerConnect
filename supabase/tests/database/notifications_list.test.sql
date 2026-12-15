-- PRD §15. Proves R-14, N-05, N-19, DB-05, DB-06, DB-S02 for the /notifications list: each new row
-- is stamped by the database clock, a person reads only their own rows, and read_at on their own
-- row is the only thing a client can change.
begin;
select plan(43);

-- Ids: c0xx users, c1xx requests, c2xx bookings, c3xx notifications.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000c001', 'fixture-notice-student@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000c002', 'fixture-notice-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000c003', 'fixture-notice-stranger@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000c004', 'fixture-notice-suspended@pgtap.invalid');
update public.profiles set age_eligibility_confirmed = true
 where id in ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000c002',
              '00000000-0000-0000-0000-00000000c003', '00000000-0000-0000-0000-00000000c004');
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-00000000c004';

insert into public.requests (id, requester_id, description) values
  ('00000000-0000-0000-0000-00000000c101', '00000000-0000-0000-0000-00000000c001', 'Help');
insert into public.notifications (id, user_id, type, payload) values
  ('00000000-0000-0000-0000-00000000c301', '00000000-0000-0000-0000-00000000c001', 'booking_cancelled',
   '{"booking_id":"00000000-0000-0000-0000-00000000c201"}'),
  ('00000000-0000-0000-0000-00000000c302', '00000000-0000-0000-0000-00000000c002', 'matching_request',
   '{"request_id":"00000000-0000-0000-0000-00000000c101"}'),
  ('00000000-0000-0000-0000-00000000c304', '00000000-0000-0000-0000-00000000c004', 'booking_cancelled',
   '{"booking_id":"00000000-0000-0000-0000-00000000c201"}');

-- The shape.
select columns_are(
  'public', 'notifications', array['id', 'user_id', 'type', 'payload', 'read_at', 'created_at'],
  'r14_columns: the PRD columns plus created_at, and nothing more'
);
select col_type_is(
  'public', 'notifications', 'created_at', 'timestamp with time zone', 'r14_type: timestamptz'
);
select col_not_null('public', 'notifications', 'created_at', 'r14_not_null: always set');
select col_default_is('public', 'notifications', 'created_at', 'now()', 'r14_default: now()');
select is(
  (select pg_get_indexdef('public.notifications_user_id_created_at_id_idx'::regclass)),
  'CREATE INDEX notifications_user_id_created_at_id_idx ON public.notifications '
  || 'USING btree (user_id, created_at DESC, id DESC)',
  'dbs02_list_index: one person, newest first'
);
select has_index(
  'public', 'notifications', 'notifications_user_id_read_at_idx', array['user_id', 'read_at'],
  'dbs02_unread_index: the unread count keeps its index'
);
select ok(
  not exists (select 1 from pg_publication_tables
    where schemaname = 'public' and tablename = 'notifications'),
  'n06_no_realtime: the table is in no Realtime publication'
);

-- The server clock. now() is the transaction's start, so it is the same for the whole test.
select is(
  (select created_at from public.notifications where id = '00000000-0000-0000-0000-00000000c301'),
  now(), 'r14_stamped: a new notification gets the database time'
);

-- The real writers.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c002","role":"authenticated"}';
select lives_ok(
  $$select public.claim_request('00000000-0000-0000-0000-00000000c101',
                                '00000000-0000-0000-0000-00000000c002')$$,
  'claim: the tutor claims the request'
);
select lives_ok(
  $$insert into public.messages (booking_id, content)
    select id, 'Hello' from public.bookings
     where request_id = '00000000-0000-0000-0000-00000000c101'$$,
  'message: the tutor writes in the chat'
);
reset role;
select results_eq(
  $$select n.type collate "default", n.created_at = now(), n.read_at is null,
           n.payload = jsonb_build_object('booking_id', b.id)
      from public.notifications n
      join public.bookings b on b.request_id = '00000000-0000-0000-0000-00000000c101'
     where n.user_id = '00000000-0000-0000-0000-00000000c001' and n.type <> 'booking_cancelled'
     order by n.type$$,
  $$values ('new_message'::text, true, true, true), ('request_claimed'::text, true, true, true)$$,
  'r14_writers: claim_request and a chat message still notify, dated, unread and with ids only'
);

-- Reading: own rows only.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}';
select is(
  (select array_agg(type order by type) from public.notifications),
  array['booking_cancelled', 'new_message', 'request_claimed'],
  'n05_own: the recipient reads their own three rows and no others'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c002","role":"authenticated"}';
select is(
  (select array_agg(id) from public.notifications),
  array['00000000-0000-0000-0000-00000000c302'::uuid],
  'n05_other: the other person in the same booking reads only their own row'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}';
select is_empty($$select id from public.notifications$$, 'n05_stranger: a stranger reads none');
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}';
select is_empty(
  $$select id from public.notifications$$, 'n05_suspended_read: a suspended recipient reads none'
);
select is_empty(
  $$update public.notifications set read_at = now() returning id$$,
  'n05_suspended_update: a suspended recipient can mark nothing read'
);
reset role;
set local role anon;
select throws_ok(
  $$select id from public.notifications$$, '42501', null, 'anon_read: a signed-out visitor is refused'
);
select throws_ok(
  $$update public.notifications set read_at = now()$$,
  '42501', null, 'anon_update: a signed-out visitor is refused'
);
select throws_ok(
  $$insert into public.notifications (user_id, type)
    values ('00000000-0000-0000-0000-00000000c001', 'new_message')$$,
  '42501', null, 'anon_insert: a signed-out visitor is refused'
);
select throws_ok(
  $$delete from public.notifications$$, '42501', null, 'anon_delete: a signed-out visitor is refused'
);
reset role;

-- Writing: someone else's row.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}';
select is_empty(
  $$update public.notifications set read_at = now()
     where id = '00000000-0000-0000-0000-00000000c301' returning id$$,
  'n05_other_update: a stranger marking someone else''s row read changes nothing'
);
reset role;
select is(
  (select count(*) from public.notifications
    where id::text like '00000000-0000-0000-0000-00000000c3%' and read_at is not null),
  0::bigint, 'n05_all_unread: every row is still unread after those attempts'
);

-- Writing: your own row. Each column but read_at is refused by the grant, not silently skipped.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}';
select throws_ok(
  $$update public.notifications set id = gen_random_uuid()$$, '42501', null, 'db05_id: refused'
);
select throws_ok(
  $$update public.notifications set type = 'new_message'$$, '42501', null, 'db05_type: refused'
);
select throws_ok(
  $$update public.notifications set payload = '{}'$$, '42501', null, 'db05_payload: refused'
);
select throws_ok(
  $$update public.notifications set user_id = '00000000-0000-0000-0000-00000000c003'$$,
  '42501', null, 'db05_user_id: refused'
);
select throws_ok(
  $$update public.notifications set created_at = now() - interval '1 day'$$,
  '42501', null, 'db05_created_at: refused'
);
select throws_ok(
  $$update public.notifications set read_at = now(), type = 'new_message'$$,
  '42501', null, 'db05_mixed: read_at together with another column is refused as a whole'
);
select throws_ok(
  $$insert into public.notifications (user_id, type)
    values ('00000000-0000-0000-0000-00000000c001', 'new_message')$$,
  '42501', null, 'db05_insert: a client cannot write itself a notification'
);
select throws_ok(
  $$insert into public.notifications (user_id, type)
    values ('00000000-0000-0000-0000-00000000c003', 'new_message')$$,
  '42501', null, 'db05_insert_other: nor one for someone else'
);
select throws_ok(
  $$delete from public.notifications where id = '00000000-0000-0000-0000-00000000c301'$$,
  '42501', null, 'db06_delete: a client cannot delete its own notification'
);
select results_eq(
  $$update public.notifications set read_at = now()
     where id = '00000000-0000-0000-0000-00000000c301' returning id$$,
  $$values ('00000000-0000-0000-0000-00000000c301'::uuid)$$,
  'r14_mark_read: the recipient marks one row read'
);
select is(
  (select count(*) from public.notifications where read_at is null),
  2::bigint, 'r14_unread_count: only that row left the unread count'
);
reset role;
select results_eq(
  $$select column_name::text collate "default" from information_schema.column_privileges
     where table_schema = 'public' and table_name = 'notifications'
       and grantee = 'authenticated' and privilege_type = 'UPDATE'$$,
  $$values ('read_at')$$,
  'db05_grant: read_at is the only column a client can update'
);
select ok(
  not has_any_column_privilege('authenticated', 'public.notifications', 'insert')
  and not has_table_privilege('authenticated', 'public.notifications', 'delete')
  and not has_table_privilege('authenticated', 'public.notifications', 'truncate')
  and not has_any_column_privilege('anon', 'public.notifications', 'select')
  and not has_any_column_privilege('anon', 'public.notifications', 'update')
  and not has_any_column_privilege('anon', 'public.notifications', 'insert'),
  'db06_grants: no client insert, delete or truncate, and nothing at all for anon'
);
select results_eq(
  $$select policyname::text collate "default", cmd collate "default" from pg_policies
     where schemaname = 'public' and tablename = 'notifications' order by 1$$,
  $$values ('notifications_select_recipient', 'SELECT'),
           ('notifications_update_read_recipient', 'UPDATE')$$,
  'db05_policies: still the same two policies'
);

-- Paging by (created_at, id): rows that share a time are neither skipped nor repeated.
insert into public.notifications (id, user_id, type, created_at)
select ('00000000-0000-0000-0000-00000000c9' || lpad(n::text, 2, '0'))::uuid,
       '00000000-0000-0000-0000-00000000c003', 'new_message',
       timestamptz '2026-01-01 00:00:00.123456+00' + interval '1 day' * (n / 4)
  from generate_series(0, 9) as n;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}';
create temporary table page_one as
  select id, created_at from public.notifications
   order by created_at desc, id desc limit 5;
create temporary table page_two as
  select n.id, n.created_at
    from public.notifications n,
         (select * from page_one order by created_at, id limit 1) as last_seen
   where n.created_at <= last_seen.created_at
     and (n.created_at < last_seen.created_at or n.id < last_seen.id)
   order by n.created_at desc, n.id desc limit 5;
reset role;
select is((select count(*) from page_one), 5::bigint, 'css14_page_one: a full first page');
select is((select count(*) from page_two), 5::bigint, 'css14_page_two: the rest on the second');
select is_empty(
  $$select id from page_one intersect select id from page_two$$, 'css14_no_repeat: no row twice'
);
select is(
  (select count(*) from (select id from page_one union select id from page_two) as seen),
  10::bigint, 'css14_no_gap: the two pages hold all ten rows'
);
select is(
  (select right(min(id::text), 2) from page_one), '05',
  'css14_split_tie: the page break falls inside a group that shares one time'
);

-- SEC-C02: a token without a user, with rows in the table.
set local role authenticated;
set local request.jwt.claims to '{"role":"authenticated"}';
select is_empty(
  $$select id from public.notifications$$, 'n05_no_user: a token without a user reads none'
);
select is_empty(
  $$update public.notifications set read_at = now() returning id$$,
  'n05_no_user_update: and marks none read'
);
reset role;

select * from finish();
rollback;
