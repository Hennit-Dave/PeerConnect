-- PRD §8, §12. Proves N-01, N-05, N-06, N-11, N-12; DB-01 to DB-07, DB-18, SEC-02.
begin;
select plan(29);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000f001', 'fixture-chat-req@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f002', 'fixture-chat-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f003', 'fixture-chat-stranger@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f004', 'fixture-chat-suspended@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f005', 'fixture-chat-unconfirmed@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f006', 'fixture-chat-blocked@pgtap.invalid');

update public.profiles
   set age_eligibility_confirmed = true,
       policy_accepted_at = now()
 where id <> '00000000-0000-0000-0000-00000000f005';

insert into public.requests (id, requester_id, description, status) values
  ('00000000-0000-0000-0000-00000000f011', '00000000-0000-0000-0000-00000000f001', 'Active chat req', 'claimed'),
  ('00000000-0000-0000-0000-00000000f012', '00000000-0000-0000-0000-00000000f004', 'Suspended chat req', 'claimed'),
  ('00000000-0000-0000-0000-00000000f013', '00000000-0000-0000-0000-00000000f005', 'Uneligible chat req', 'claimed'),
  ('00000000-0000-0000-0000-00000000f014', '00000000-0000-0000-0000-00000000f006', 'Blocked chat req', 'claimed');

insert into public.bookings (id, request_id, requester_id, tutor_id) values
  ('00000000-0000-0000-0000-00000000f021', '00000000-0000-0000-0000-00000000f011',
    '00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002'),
  ('00000000-0000-0000-0000-00000000f022', '00000000-0000-0000-0000-00000000f012',
    '00000000-0000-0000-0000-00000000f004', '00000000-0000-0000-0000-00000000f002'),
  ('00000000-0000-0000-0000-00000000f023', '00000000-0000-0000-0000-00000000f013',
    '00000000-0000-0000-0000-00000000f005', '00000000-0000-0000-0000-00000000f002'),
  ('00000000-0000-0000-0000-00000000f024', '00000000-0000-0000-0000-00000000f014',
    '00000000-0000-0000-0000-00000000f006', '00000000-0000-0000-0000-00000000f002');

insert into public.messages (id, booking_id, sender_id, content) values
  ('00000000-0000-0000-0000-00000000f032', '00000000-0000-0000-0000-00000000f022',
    '00000000-0000-0000-0000-00000000f002', 'Before suspension'),
  ('00000000-0000-0000-0000-00000000f033', '00000000-0000-0000-0000-00000000f023',
    '00000000-0000-0000-0000-00000000f002', 'Readable while unconfirmed'),
  ('00000000-0000-0000-0000-00000000f034', '00000000-0000-0000-0000-00000000f024',
    '00000000-0000-0000-0000-00000000f002', 'Before block');

update public.profiles
   set is_suspended = true
 where id = '00000000-0000-0000-0000-00000000f004';

insert into public.blocks (blocker_id, blocked_id) values
  ('00000000-0000-0000-0000-00000000f002', '00000000-0000-0000-0000-00000000f006');

-- 1-7. RLS, column grants, and Realtime publication.
select is(
  (select relrowsecurity from pg_class
    where relnamespace = 'public'::regnamespace and relname = 'messages'),
  true,
  'n05: RLS is enabled on public.messages'
);
select is(
  (select array_agg(column_name::text order by column_name)
     from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'messages'
      and grantee = 'authenticated' and privilege_type = 'SELECT'),
  array['booking_id', 'content', 'created_at', 'id', 'read_at', 'sender_id']::text[],
  'db04: authenticated selects all message columns'
);
select is(
  (select array_agg(column_name::text order by column_name)
     from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'messages'
      and grantee = 'authenticated' and privilege_type = 'INSERT'),
  array['booking_id', 'content']::text[],
  'sec02: authenticated inserts only booking_id and content'
);
select is(
  (select array_agg(column_name::text order by column_name)
     from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'messages'
      and grantee = 'authenticated' and privilege_type = 'UPDATE'),
  array['read_at']::text[],
  'db04: authenticated updates only read_at'
);
select is(
  (select count(*)::integer
     from information_schema.table_privileges
    where table_schema = 'public' and table_name = 'messages'
      and grantee = 'authenticated' and privilege_type = 'DELETE'),
  0,
  'db04: authenticated has no DELETE grant on messages'
);
select is(
  (select count(*)::integer
     from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'messages'
      and grantee = 'anon'),
  0,
  'n05: anon has no column grants on messages'
);
select ok(
  exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public'
       and tablename = 'messages'
  ),
  'n06: public.messages is published to supabase_realtime'
);

-- 8-13. Content checks, trimming, and forged sender_id.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f001","role":"authenticated"}';

select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f021', E'   \n\t  ')$$,
  '23514',
  null,
  'n12: whitespace-only content is rejected'
);
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f021', repeat('a', 1001))$$,
  '23514',
  null,
  'n12: content over 1000 chars is rejected'
);
select lives_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f021', E'  line 1\nline 2  ')$$,
  'db04: valid insert without sender_id succeeds for participant'
);
reset role;

select is(
  (select content from public.messages
    where booking_id = '00000000-0000-0000-0000-00000000f021'
    order by created_at desc limit 1),
  E'line 1\nline 2',
  'content: outer whitespace trimmed while inner newline preserved'
);
select is(
  (select read_at from public.messages
    where booking_id = '00000000-0000-0000-0000-00000000f021'
    order by created_at desc limit 1),
  null::timestamptz,
  'read_at: starts null on insert'
);

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f001","role":"authenticated"}';
select throws_ok(
  $$insert into public.messages (booking_id, sender_id, content)
    values (
      '00000000-0000-0000-0000-00000000f021',
      '00000000-0000-0000-0000-00000000f002',
      'forged'
    )$$,
  '42501',
  null,
  'sec02: passing sender_id directly is rejected'
);

-- 14-15. Stranger cannot insert or select.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f003","role":"authenticated"}';
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f021', 'hi')$$,
  '42501',
  null,
  'n11: stranger cannot insert message'
);
select is_empty(
  $$select id from public.messages
     where booking_id = '00000000-0000-0000-0000-00000000f021'$$,
  'n11: stranger reads zero messages'
);

-- 16-17. Suspended participant cannot insert or select.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f004","role":"authenticated"}';
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f022', 'hi')$$,
  '42501',
  null,
  'n05: suspended participant cannot insert message'
);
select is_empty(
  $$select id from public.messages
     where booking_id = '00000000-0000-0000-0000-00000000f022'$$,
  'n05: suspended participant reads zero messages'
);

-- 18-19. Uneligible participant cannot insert, can still select.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f005","role":"authenticated"}';
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f023', 'hi')$$,
  '42501',
  null,
  'n01: unconfirmed participant cannot insert message'
);
select is(
  (select count(*)::integer from public.messages
    where booking_id = '00000000-0000-0000-0000-00000000f023'),
  1,
  'n01: unconfirmed participant can still read existing messages'
);

-- 20-21. Blocked pair cannot insert, can still select pre-existing messages.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f006","role":"authenticated"}';
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f024', 'hi')$$,
  '42501',
  null,
  'block: blocked participant cannot insert message'
);
select is(
  (select count(*)::integer from public.messages
    where booking_id = '00000000-0000-0000-0000-00000000f024'),
  1,
  'block: blocked participant can still read pre-existing messages'
);

-- 22-25. Content/delete immutability and unauthorized read_at updates.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f001","role":"authenticated"}';
select throws_ok(
  $$update public.messages set content = 'edited'
     where booking_id = '00000000-0000-0000-0000-00000000f021'$$,
  '42501',
  null,
  'db04: content cannot be updated'
);
select throws_ok(
  $$delete from public.messages
     where booking_id = '00000000-0000-0000-0000-00000000f021'$$,
  '42501',
  null,
  'db04: messages cannot be deleted'
);
update public.messages set read_at = now()
 where booking_id = '00000000-0000-0000-0000-00000000f021';
reset role;
select is(
  (select read_at from public.messages
    where booking_id = '00000000-0000-0000-0000-00000000f021'
    order by created_at desc limit 1),
  null::timestamptz,
  'read_at: sender cannot mark own message read'
);

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f003","role":"authenticated"}';
update public.messages set read_at = now()
 where booking_id = '00000000-0000-0000-0000-00000000f021';
reset role;
select is(
  (select read_at from public.messages
    where booking_id = '00000000-0000-0000-0000-00000000f021'
    order by created_at desc limit 1),
  null::timestamptz,
  'read_at: stranger cannot mark message read'
);

-- 26-29. Valid recipient marks read with server timestamp, cannot clear or re-stamp.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f002","role":"authenticated"}';
select lives_ok(
  $$update public.messages set read_at = '2020-01-01T00:00:00Z'::timestamptz
     where booking_id = '00000000-0000-0000-0000-00000000f021'$$,
  'read_at: recipient marks incoming message read'
);
reset role;
select ok(
  (select read_at > '2020-01-02T00:00:00Z'::timestamptz from public.messages
    where booking_id = '00000000-0000-0000-0000-00000000f021'
    order by created_at desc limit 1),
  'read_at: trigger overwrites client time with server now()'
);

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f002","role":"authenticated"}';
select throws_ok(
  $$update public.messages set read_at = null
     where booking_id = '00000000-0000-0000-0000-00000000f021'$$,
  'P0001',
  'not_allowed',
  'read_at: clearing read_at is rejected'
);
select throws_ok(
  $$update public.messages set read_at = now()
     where booking_id = '00000000-0000-0000-0000-00000000f021'$$,
  'P0001',
  'not_allowed',
  'read_at: updating read_at a second time is rejected'
);
reset role;

select * from finish();
rollback;
