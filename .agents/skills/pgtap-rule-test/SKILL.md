---
name: pgtap-rule-test
description: Write a pgTAP test that proves a PeerConnect database never-rule. Use for "pgTAP", "supabase test db", "test RLS", "test policy", "test function", "test trigger", "impersonate user", "authenticated role", "anon role", "suspended user test", "blocked user test", "forged id", "throws_ok", "is_empty", "unverified", "D-03", "DB-19".
---

# pgtap-rule-test

Teaches how to prove a database rule by acting as the wrong user and watching the database refuse.
Laws live in `.agents/rules/database-schema.md` (DB-19). AGENTS.md D-03 and `.agents/rules/security.md` SEC-C02 say which failing cases to cover. CS-S18 and CS-S19 set naming and the local-only run.

## Steps

1. List every never-rule your change touches (N-01 to N-16). One rule gets at least one test.
2. Make the file `supabase/tests/database/<table-or-function>.test.sql`. One file per table or function (CS-S18).
3. Wrap the file in `begin; select plan(n); ... select * from finish(); rollback;`. The `rollback` leaves no data behind.
4. Create fixtures as the default superuser role. Insert into `auth.users` (`id`, `email`). The new-user trigger creates each `profiles` row.
5. Use fake ids and `@example.test` emails (DB-S05). Give each fixture a role in its name: requester, tutor, stranger, suspended, blocked.
6. Set fixture state as the superuser: `update public.profiles set age_eligibility_confirmed = true ...`, `is_suspended = true ...`.
7. Switch to a user with `set local role authenticated;` and `set local request.jwt.claims to '{"sub":"<uuid>","role":"authenticated"}';`.
8. Run the action. Check the result with the matcher from the table below.
9. Switch back with `reset role;` before the next fixture change. Switch to the next user with step 7.
10. Test the failing case first, then the allowed case. Cover each case SEC-C02 lists: signed out, suspended, blocked, not a participant, forged id.
11. Count the assertions and set `plan(n)` to that number.
12. Run `supabase test db` on the local stack. Read the output. A passing count is the evidence for the report.
13. If the local stack cannot run, mark every rule you touched **unverified** in the report. Never write "met" (D-03).
14. Load `task-closeout`.

## What to assert, and with what

| You want to prove | Act as | Matcher |
|---|---|---|
| Signed-out or `anon` is blocked | `set local role anon` | `throws_ok(sql, '42501', null, desc)` |
| A function refuses | `authenticated` with the wrong claims | `throws_ok(sql, 'P0001', 'code', desc)` |
| RLS hides rows | `authenticated` | `is_empty(sql, desc)` |
| RLS blocks an update or delete | `authenticated` | `is_empty($$update ... returning id$$, desc)` |
| A column grant blocks a write | `authenticated` | `throws_ok(sql, '42501', null, desc)` |
| A `CHECK` or `UNIQUE` rejects | `authenticated` or superuser | `throws_ok(sql, '23514' or '23505', null, desc)` |
| The allowed path works | `authenticated` | `lives_ok(sql, desc)` and `is(...)` on the new state |
| Row count is exact | any | `is((select count(*) from ...), 1::bigint, desc)` |

## Skeleton (`claim_request`)

```sql
-- PRD §6. Proves N-07 and N-09.
begin;
select plan(7);

-- Fixtures: run as the superuser. The trigger creates each profile.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'requester@example.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'tutor@example.test'),
  ('00000000-0000-0000-0000-0000000000c1', 'second-tutor@example.test');

update public.profiles set age_eligibility_confirmed = true;

insert into public.requests (id, requester_id, description)
values ('00000000-0000-0000-0000-0000000000d1',
        '00000000-0000-0000-0000-0000000000a1', 'Help with limits');

-- Forged tutor_id: acting as the tutor, passing someone else's id.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';

select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-0000000000d1',
                                '00000000-0000-0000-0000-0000000000c1')$$,
  'P0001', 'not_allowed', 'rejects a forged tutor_id');

-- Own request.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';

select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-0000000000d1',
                                '00000000-0000-0000-0000-0000000000a1')$$,
  'P0001', 'own_request', 'rejects a claim on your own request');

-- Allowed path, then the race loser.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';

select lives_ok(
  $$select public.claim_request('00000000-0000-0000-0000-0000000000d1',
                                '00000000-0000-0000-0000-0000000000b1')$$,
  'first tutor claims the request');

set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';

select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-0000000000d1',
                                '00000000-0000-0000-0000-0000000000c1')$$,
  'P0001', 'already_claimed', 'rejects a second claim');

reset role;

select is((select count(*) from public.bookings
           where request_id = '00000000-0000-0000-0000-0000000000d1'),
          1::bigint, 'exactly one booking exists');

select is((select scheduled_start_utc from public.bookings
           where request_id = '00000000-0000-0000-0000-0000000000d1'),
          null, 'booking starts with NULL times (R-01)');

-- anon cannot execute.
set local role anon;
select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-0000000000d1',
                                '00000000-0000-0000-0000-0000000000b1')$$,
  '42501', null, 'anon cannot execute claim_request');
reset role;

select * from finish();
rollback;
```

The file above has 7 assertions, so `plan(7)`. Change `plan(n)` whenever you add or remove one.

## Edge Function rules

pgTAP cannot test an Edge Function. Use one of these (D-03):

- A Deno test for pure helpers: `deno test` inside the function folder.
- A written curl check with its output pasted in the report. Include the no-header, wrong-header and correct-header cases (`edge-function-job` has the matrix).

## Traps

- Testing as the superuser. Superusers and table owners bypass RLS. The test goes green and proves nothing. Always `set local role`.
- Forgetting `reset role` before changing fixtures. The next insert then runs as `authenticated` and fails for the wrong reason.
- Expecting an error from a denied `UPDATE` under RLS. RLS filters the row, so zero rows change with no error. Assert on `is_empty(... returning id)` or on the unchanged value.
- Expecting empty results when the table privilege is revoked. A revoked privilege raises `42501`. RLS filtering returns empty.
- Setting claims without `role`. `auth.uid()` reads `sub`, but Supabase code often reads `role` too. Set both.
- Unset claims. `auth.uid()` returns NULL and every check looks like "signed out". That can hide a real bug in the signed-in path.
- Testing only the success path. A rule is proved by its refusal (SEC-C02).
- Using `throws_ok` with only a text pattern. Give the 4-argument form: SQLSTATE, message, description.
- Deleting, skipping or loosening a test to make it pass (U-03, DB-19).
- Pointing a test at the hosted project (CS-S19, N-23).
- A wrong `plan(n)`. pgTAP reports the mismatch. Fix the count, not the assertions.
- Real names or emails in fixtures (DB-S05).

## Verify before done

- [ ] Every never-rule you touched has a refusal test and a success test.
- [ ] Each case in SEC-C02 that applies to the change has a named test: signed out, suspended, blocked, non-participant, forged id.
- [ ] Every user switch uses `set local role` and sets claims.
- [ ] `plan(n)` equals the assertion count.
- [ ] `supabase test db` output shows all files `ok`, with no skipped or todo tests.
- [ ] The report names each test and the result.

**Tests to write** in every new test file:

1. One refusal per guard in the function or policy.
2. One success path.
3. One `anon` denial.
4. One suspended-user denial.
5. One boundary pair for any numeric limit: the last allowed value and the first refused value.
