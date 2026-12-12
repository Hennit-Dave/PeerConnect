-- PRD §5, §6, §12. Proves N-05, N-08, DB-12: internal RLS helpers are not exposed in public.
begin;
select plan(8);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000701', 'fixture-user-a@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000702', 'fixture-user-b@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000703', 'fixture-user-c@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000704', 'fixture-suspended@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true;
update public.profiles
   set is_suspended = true
 where id = '00000000-0000-0000-0000-000000000704';

insert into public.blocks (blocker_id, blocked_id)
values ('00000000-0000-0000-0000-000000000701', '00000000-0000-0000-0000-000000000702');

-- 1. Blocked user B cannot call public.has_block_between(A, B)
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000702","role":"authenticated"}';
select throws_ok(
  $$select public.has_block_between(
      '00000000-0000-0000-0000-000000000701',
      '00000000-0000-0000-0000-000000000702'
    )$$,
  '42883', null,
  'leak_blocked_user: blocked user cannot call public.has_block_between'
);
reset role;

-- 2. Third user C cannot call public.has_block_between(A, B) or public.is_profile_active(suspended)
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000703","role":"authenticated"}';
select throws_ok(
  $$select public.has_block_between(
      '00000000-0000-0000-0000-000000000701',
      '00000000-0000-0000-0000-000000000702'
    )$$,
  '42883', null,
  'leak_third_party_block: stranger cannot call public.has_block_between'
);
select throws_ok(
  $$select public.is_profile_active('00000000-0000-0000-0000-000000000704')$$,
  '42883', null,
  'leak_suspension_status: stranger cannot call public.is_profile_active'
);
select throws_ok(
  $$select public.is_active_user()$$,
  '42883', null,
  'helper_moved: public.is_active_user is not exposed in public'
);
select throws_ok(
  $$select public.require_eligible_user()$$,
  '42883', null,
  'helper_moved: public.require_eligible_user is not exposed in public'
);
select throws_ok(
  $$select private.notify_matching_tutors('00000000-0000-0000-0000-000000000701')$$,
  '42501', null,
  'notify_helper_denied: authenticated cannot execute private.notify_matching_tutors'
);
select throws_ok(
  $$select private.materialize_slots(null)$$,
  '42501', null,
  'materialize_helper_denied: authenticated cannot execute private.materialize_slots'
);
reset role;

-- 3. Catalog guard: only intended client RPCs are executable by authenticated in public
select is(
  (
    select array_agg(p.proname::text order by p.proname)
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.prosecdef = true
       and has_function_privilege('authenticated', p.oid, 'EXECUTE')
  ),
  array['book_slot', 'cancel_booking', 'claim_request', 'complete_booking', 'create_request', 'get_booking_zones', 'get_call_access', 'get_own_eligibility', 'is_reschedule_window_open', 'reschedule_booking', 'save_availability']::text[],
  'catalog_guard: only intended client RPCs are executable by authenticated in public'
);

select * from finish();
rollback;
