-- PRD §12. Proves R-12, N-05, N-07, N-08, L-13, DB-05, DB-06 for unblocking: only the person who
-- blocked can undo it, nobody else learns anything, and browse, claim and booking work again.
begin;
select plan(32);

-- Ids: d0xx users, d1xx requests, d2xx bookings, d3xx slots, d4xx blocks.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000d001', 'fixture-unblock-blocker@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000d002', 'fixture-unblock-blocked@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000d003', 'fixture-unblock-stranger@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000d004', 'fixture-unblock-suspended@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true
 where id::text like '00000000-0000-0000-0000-00000000d00%';
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-00000000d004';

-- One open request each, and a claimed one of the blocked person with the blocker as tutor.
insert into public.requests (id, requester_id, description, status) values
  ('00000000-0000-0000-0000-00000000d101', '00000000-0000-0000-0000-00000000d001', 'By the blocker', 'open'),
  ('00000000-0000-0000-0000-00000000d102', '00000000-0000-0000-0000-00000000d002', 'By the blocked', 'open'),
  ('00000000-0000-0000-0000-00000000d103', '00000000-0000-0000-0000-00000000d002', 'Already claimed', 'claimed');
insert into public.bookings (id, request_id, requester_id, tutor_id, status) values
  ('00000000-0000-0000-0000-00000000d203', '00000000-0000-0000-0000-00000000d103',
   '00000000-0000-0000-0000-00000000d002', '00000000-0000-0000-0000-00000000d001', 'confirmed');
insert into public.availability_slots (id, tutor_id, start_utc, end_utc) values
  ('00000000-0000-0000-0000-00000000d301', '00000000-0000-0000-0000-00000000d001',
   now() + interval '1 day', now() + interval '1 day 1 hour');

insert into public.blocks (id, blocker_id, blocked_id) values
  ('00000000-0000-0000-0000-00000000d401', '00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000d002'),
  ('00000000-0000-0000-0000-00000000d402', '00000000-0000-0000-0000-00000000d004', '00000000-0000-0000-0000-00000000d002');

-- Shape.
select results_eq(
  $$select policyname::text collate "default", cmd collate "default", roles::text collate "default" from pg_policies
     where schemaname = 'public' and tablename = 'blocks' order by policyname$$,
  $$values ('blocks_delete_blocker', 'DELETE', '{authenticated}'),
           ('blocks_insert_blocker', 'INSERT', '{authenticated}'),
           ('blocks_select_blocker', 'SELECT', '{authenticated}')$$,
  'db05_policies: insert, select and delete for authenticated, and no update policy'
);
select ok(
  not has_any_column_privilege('authenticated', 'public.blocks', 'update')
  and not has_table_privilege('authenticated', 'public.blocks', 'truncate')
  and not has_table_privilege('anon', 'public.blocks', 'delete'),
  'db06_rights: no client can update or truncate, and anon cannot delete'
);
select col_is_unique(
  'public', 'blocks', array['blocker_id', 'blocked_id'],
  'l13_unique: one block per pair and direction still holds'
);

-- While the block stands.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d001","role":"authenticated"}';
select is_empty(
  $$select id from public.requests where id = '00000000-0000-0000-0000-00000000d102'$$,
  'n08_before_blocker: the blocker does not see the other request'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d002","role":"authenticated"}';
select is_empty(
  $$select id from public.requests where id = '00000000-0000-0000-0000-00000000d101'$$,
  'n08_before_blocked: the blocked person does not see the other request'
);
select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-00000000d101', '00000000-0000-0000-0000-00000000d002')$$,
  'P0001', 'blocked', 'n07_before_claim: the claim is refused'
);
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-00000000d203', '00000000-0000-0000-0000-00000000d301')$$,
  'P0001', 'not_allowed', 'before_book: picking a time is refused'
);

-- People who may not remove it. A delete that matches nothing gives no error and no hint.
set local role anon;
select throws_ok(
  $$delete from public.blocks$$,
  '42501', null, 'anon_delete: a signed-out visitor cannot unblock'
);
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d002","role":"authenticated"}';
select is_empty(
  $$delete from public.blocks where blocker_id = '00000000-0000-0000-0000-00000000d001' returning id$$,
  'r12_blocked: the blocked person cannot remove the block'
);
select is_empty(
  $$delete from public.blocks returning id$$,
  'r12_blocked_all: an unfiltered delete by the blocked person removes nothing'
);
select is_empty(
  $$select id from public.blocks$$,
  'r12_blocked_reads: the blocked person sees no block row'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d003","role":"authenticated"}';
select is_empty(
  $$delete from public.blocks returning id$$,
  'r12_stranger: a stranger removes nothing'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d004","role":"authenticated"}';
select is_empty(
  $$delete from public.blocks returning id$$,
  'n05_suspended: a suspended blocker cannot remove their own block'
);
set local request.jwt.claims to '{"role":"authenticated"}';
select is_empty(
  $$delete from public.blocks returning id$$,
  'n05_no_user: a token without a user removes nothing'
);
reset role;
select is(
  (select count(*) from public.blocks where id::text like '00000000-0000-0000-0000-00000000d40%'),
  2::bigint, 'refused_rows: both blocks are still there'
);

-- Nobody updates a block.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d001","role":"authenticated"}';
select throws_ok(
  $$update public.blocks set blocked_id = '00000000-0000-0000-0000-00000000d003'$$,
  '42501', null, 'db05_update_blocker: the blocker cannot edit a block'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d002","role":"authenticated"}';
select throws_ok(
  $$update public.blocks set blocked_id = '00000000-0000-0000-0000-00000000d003'$$,
  '42501', null, 'db05_update_blocked: the blocked person cannot edit a block'
);
set local role anon;
select throws_ok(
  $$update public.blocks set blocked_id = '00000000-0000-0000-0000-00000000d003'$$,
  '42501', null, 'anon_update: a signed-out visitor cannot edit a block'
);

-- The blocker undoes it.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d001","role":"authenticated"}';
select results_eq(
  $$delete from public.blocks where blocked_id = '00000000-0000-0000-0000-00000000d002' returning id$$,
  $$values ('00000000-0000-0000-0000-00000000d401'::uuid)$$,
  'r12_blocker: the blocker removes their own block'
);
select is_empty(
  $$delete from public.blocks where blocked_id = '00000000-0000-0000-0000-00000000d002' returning id$$,
  'r12_twice: unblocking again is harmless'
);
reset role;
select is(
  (select count(*) from public.blocks where id = '00000000-0000-0000-0000-00000000d402'),
  1::bigint, 'r12_only_own: the other person''s block is untouched'
);
select is(
  (select count(*) from public.notifications
    where user_id::text like '00000000-0000-0000-0000-00000000d00%'),
  0::bigint, 'r12_not_told: neither the block nor its removal notified anyone'
);

-- Everything works again, in both directions.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d001","role":"authenticated"}';
select isnt_empty(
  $$select id from public.requests where id = '00000000-0000-0000-0000-00000000d102'$$,
  'n08_after_blocker: the other request is back for the blocker'
);
select lives_ok(
  $$select public.claim_request('00000000-0000-0000-0000-00000000d102', '00000000-0000-0000-0000-00000000d001')$$,
  'n07_after_blocker: the blocker can claim the other request'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d002","role":"authenticated"}';
select isnt_empty(
  $$select id from public.requests where id = '00000000-0000-0000-0000-00000000d101'$$,
  'n08_after_blocked: the other request is back for the person who was blocked'
);
select lives_ok(
  $$select public.claim_request('00000000-0000-0000-0000-00000000d101', '00000000-0000-0000-0000-00000000d002')$$,
  'n07_after_blocked: the person who was blocked can claim too'
);
select lives_ok(
  $$select public.book_slot('00000000-0000-0000-0000-00000000d203', '00000000-0000-0000-0000-00000000d301')$$,
  'after_book: picking a time works again'
);
select lives_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000d203', 'Hello again')$$,
  'after_chat: chat works again'
);

-- Blocking again works, and L-13 still refuses a double.
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d001","role":"authenticated"}';
select lives_ok(
  $$insert into public.blocks (blocker_id, blocked_id)
    values ('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000d002')$$,
  'block_again: the same person can be blocked again after an unblock'
);
select throws_ok(
  $$insert into public.blocks (blocker_id, blocked_id)
    values ('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000d002')$$,
  '23505', null, 'l13_duplicate: a second block of the same person is refused'
);
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000d203', 'Blocked again')$$,
  '42501', null, 'block_again_chat: a block closes the chat for the blocker too'
);
reset role;
select is(
  (select status::text from public.bookings where id = '00000000-0000-0000-0000-00000000d203'),
  'confirmed', 'block_keeps_booking: a block does not cancel a booking'
);

select * from finish();
rollback;
