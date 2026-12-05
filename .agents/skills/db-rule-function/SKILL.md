---
name: db-rule-function
description: Write a PeerConnect database function or trigger that enforces a never-rule. Use for "claim_request", "cancel_booking", "complete_booking", "book_slot", "reschedule_booking", "SECURITY DEFINER", "search_path", "trigger", "advisory lock", "rate limit", "open request cap", "5 open requests", "policy_accepted_at", "avg_rating trigger", "new user profile trigger", "atomic update", "RETURNING", "raise exception", "rpc".
---

# db-rule-function

Teaches how to write one transactional function or trigger that enforces a rule the UI cannot enforce.
Laws live in `.agents/rules/database-schema.md` (DB-09, DB-11, DB-12, DB-13) and AGENTS.md section 3 (N-04, N-07 to N-16, R-01, R-02, R-06).

## Which rule goes where

| Unit | Source | Kind |
|---|---|---|
| `claim_request(request_id, tutor_id)` | PRD §6, N-07, DB-11 | function |
| `book_slot(booking_id, slot_id)` | N-09, R-01, DB-11 | function |
| `reschedule_booking(booking_id, new_slot_id)` | N-16, DB-11 | function |
| `cancel_booking(booking_id)` | R-02, DB-11 | function |
| `complete_booking(booking_id)` | R-06, DB-11 | function |
| open request cap (5) | N-13 | trigger on `requests` |
| chat limits (20 per 60 s, closed chat) | N-12 | trigger on `messages` |
| `policy_accepted_at` and false-to-true only | N-04, DB-09 | trigger on `profiles` |
| rating aggregate | N-14, DB-S03 | trigger on `ratings` |
| profile row for each new auth user | L-14 | trigger on `auth.users` |

## Steps

1. Confirm the unit is in the current phase (P-01). Read its PRD section and rule IDs from the table.
2. Read `.agents/rules/database-schema.md` in full.
3. Create the file: `supabase migration new add_<unit>`. Add the header comment with the PRD section (C-09).
4. Pick the shape:
   - A user action that changes more than one row, or that a policy cannot guard: a function.
   - A check on a row being written: a `BEFORE` trigger.
   - Prefer plain SQL where it does the job (DB-S04).
5. For a function, set `security definer` and `set search_path = public, pg_temp`. Qualify every table name with `public.` (DB-12).
6. Take the caller from `auth.uid()` through `public.require_eligible_user()` (skeleton 1). `security definer` skips RLS, so the function must repeat the suspension and eligibility checks itself.
7. Name the parameters exactly as the PRD and L-14 spell them. Qualify each use with the function name (`claim_request.request_id`) so it never clashes with a column.
8. Write the guards in the order the rule lists them. Each guard raises one fixed code (skeleton 2 shows the set). Never raise a message built from data.
9. Put the state change in one statement with the guard in its `WHERE`. Use `UPDATE ... WHERE <state is still valid> RETURNING`. Read-then-write is banned (N-09).
10. If the unit must serialize writers (a cap, a rate limit), take `pg_advisory_xact_lock` first (skeletons 4 and 5).
11. Write the notification row in the same transaction when the PRD says so. Payload holds ids only (DB-17).
12. Set execute rights on purpose (DB-12):
    - Callable by users: revoke from `public, anon`, grant to `authenticated`.
    - Trigger function: revoke from `public, anon, authenticated`. A trigger needs no grant.
    - Scheduler or Edge Function only: grant to `service_role` only.
13. Run `supabase db reset` against the local stack.
14. Load `pgtap-rule-test`. Write one test per guard and per success path.
15. Regenerate types: `supabase gen types typescript --local > src/types/database.types.ts`.
16. Run `supabase test db`, then load `task-closeout`.

## Skeletons

### 1. Caller check (shared)

```sql
create or replace function public.require_eligible_user()
returns uuid
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null or not exists (
    select 1 from public.profiles p
    where p.id = caller and p.is_suspended = false and p.age_eligibility_confirmed = true
  ) then
    raise exception 'not_allowed';
  end if;
  return caller;
end;
$$;

revoke execute on function public.require_eligible_user() from public, anon;
grant execute on function public.require_eligible_user() to authenticated;
```

### 2. `claim_request` (PRD §6, N-07)

Codes: `not_allowed`, `not_found`, `own_request`, `blocked`, `already_claimed`. The client maps each to fixed copy (SEC-06, DS-14).

```sql
-- PRD §6. Implements N-07, N-09, R-01.
create or replace function public.claim_request(request_id uuid, tutor_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller uuid := public.require_eligible_user();   -- N-07 step 2 (suspension) lives here
  v_requester uuid;
  v_claimed uuid;
  v_booking uuid;
begin
  if claim_request.tutor_id is distinct from caller then            -- step 1
    raise exception 'not_allowed';
  end if;

  select r.requester_id into v_requester
  from public.requests r
  where r.id = claim_request.request_id;
  if v_requester is null then
    raise exception 'not_found';
  end if;
  if v_requester = caller then                                      -- step 4
    raise exception 'own_request';
  end if;
  if public.has_block_between(caller, v_requester) then             -- step 3
    raise exception 'blocked';
  end if;

  update public.requests r                                          -- step 5
     set status = 'claimed'
   where r.id = claim_request.request_id and r.status = 'open'
  returning r.id into v_claimed;
  if v_claimed is null then                                         -- step 6
    raise exception 'already_claimed';
  end if;

  insert into public.bookings (request_id, requester_id, tutor_id, status)
  values (claim_request.request_id, v_requester, caller, 'confirmed')
  returning id into v_booking;                                      -- R-01: both times stay NULL

  insert into public.notifications (user_id, type, payload)
  values (v_requester, 'request_claimed', jsonb_build_object('booking_id', v_booking));

  return v_booking;
end;
$$;

revoke execute on function public.claim_request(uuid, uuid) from public, anon;
grant execute on function public.claim_request(uuid, uuid) to authenticated;
```

### 3. `complete_booking` (R-06, harmless to call twice)

```sql
-- PRD §9. Implements R-06.
create or replace function public.complete_booking(booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller uuid := public.require_eligible_user();
  v_status public.booking_status;
begin
  update public.bookings b
     set status = 'completed'
   where b.id = complete_booking.booking_id
     and b.status = 'confirmed'
     and caller in (b.requester_id, b.tutor_id)
     and b.scheduled_start_utc is not null
     and now() >= b.scheduled_start_utc;
  if found then
    return;
  end if;

  select b.status into v_status
  from public.bookings b
  where b.id = complete_booking.booking_id and caller in (b.requester_id, b.tutor_id);
  if v_status is null then
    raise exception 'not_allowed';
  end if;
  if v_status = 'completed' then
    return;
  end if;
  raise exception 'wrong_state';
end;
$$;
```

### 4. Open request cap (N-13)

```sql
-- PRD §3. Implements N-13. The advisory lock stops two parallel inserts from both seeing 4.
create or replace function public.enforce_open_request_cap()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status = 'open' then
    perform pg_advisory_xact_lock(hashtext(new.requester_id::text));
    if (
      select count(*) from public.requests r
      where r.requester_id = new.requester_id and r.status = 'open'
    ) >= 5 then
      raise exception 'request_cap_reached';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_open_request_cap() from public, anon, authenticated;

create trigger requests_cap_before_insert
  before insert on public.requests
  for each row execute function public.enforce_open_request_cap();
```

### 5. Chat limits (N-12)

```sql
-- PRD §8. Implements N-12. Reads stay allowed because this fires on INSERT only.
create or replace function public.enforce_message_limits()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status public.booking_status;
begin
  select b.status into v_status from public.bookings b where b.id = new.booking_id;
  if v_status in ('completed', 'cancelled') then
    raise exception 'chat_closed';
  end if;

  perform pg_advisory_xact_lock(hashtext(new.booking_id::text));
  if (
    select count(*) from public.messages m
    where m.booking_id = new.booking_id and m.created_at > now() - interval '60 seconds'
  ) >= 20 then
    raise exception 'rate_limited';
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_message_limits() from public, anon, authenticated;

create trigger messages_limits_before_insert
  before insert on public.messages
  for each row execute function public.enforce_message_limits();
```

### 6. `policy_accepted_at` (N-04, DB-09)

```sql
-- PRD §1. Implements N-04, DB-09. The client never supplies the timestamp.
create or replace function public.set_policy_accepted_at()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if old.age_eligibility_confirmed and not new.age_eligibility_confirmed then
    raise exception 'not_allowed';
  end if;
  if not old.age_eligibility_confirmed and new.age_eligibility_confirmed then
    new.policy_accepted_at := now();
  else
    new.policy_accepted_at := old.policy_accepted_at;
  end if;
  return new;
end;
$$;

revoke execute on function public.set_policy_accepted_at() from public, anon, authenticated;

create trigger profiles_policy_accepted_before_update
  before update on public.profiles
  for each row execute function public.set_policy_accepted_at();
```

### 7. Calling a function from the client (for the hook author)

```ts
const { data, error } = await supabase.rpc('claim_request', {
  request_id: requestId,
  tutor_id: userId,
});
```

## Traps

- Trusting the `tutor_id` argument. Compare it to `auth.uid()` and reject a mismatch (N-07 step 1).
- Skipping the suspension and eligibility checks because "RLS already covers it". `security definer` bypasses RLS.
- `SELECT` the request, check `status`, then `UPDATE`. That is read-then-write (N-09). Put the guard in the `WHERE`.
- An unqualified `request_id` in the body. It clashes with the column and Postgres raises an error.
- A `security definer` function with no `search_path`, or with unqualified table names (DB-12).
- Leaving execute on `PUBLIC`. Postgres grants it by default (DB-12).
- Putting message text, names or emails in `notifications.payload` (DB-17).
- Counting a cap or a rate limit without a lock. Two parallel inserts both pass.
- Writing `now()` from the client for `policy_accepted_at`, start times or expiry (N-04, CS-04).
- Setting `bookings.status = 'no_show'` anywhere except `sweep-no-shows` (N-10).
- Cancelling a `claimed` request directly. Cancel the booking (R-02).
- Letting `complete_booking` raise on the second call. R-06 says it is harmless.
- Using `exception when others then null`. It hides the failure (U-03).

## Verify before done

- [ ] Every guard in the rule has its own raise with its own fixed code.
- [ ] The state change is one statement with the guard in its `WHERE`.
- [ ] `search_path` is set, names are schema-qualified, execute rights are set on purpose.
- [ ] No error text built from data. No catch-all that swallows an error.
- [ ] `supabase db reset` and `supabase test db` pass on the local stack.
- [ ] Types regenerated and staged with the migration.

**Tests to write** (via `pgtap-rule-test`):

1. Signed-out caller is rejected (`not_allowed`).
2. Forged `tutor_id` is rejected.
3. Suspended caller is rejected.
4. Caller with `age_eligibility_confirmed = false` is rejected.
5. Blocked pair is rejected, in both directions (claim only).
6. Requester claiming their own request is rejected.
7. Second claim of the same request fails with `already_claimed`, and only one `bookings` row exists.
8. Non-participant is rejected (cancel, complete, book, reschedule, chat).
9. Wrong status or wrong time is rejected (complete before start; cancel after start; reschedule after start).
10. Boundaries: the 5th open request succeeds and the 6th fails; the 20th message succeeds and the 21st fails; the 2nd reschedule succeeds and the 3rd fails.
11. Chat insert fails once the booking is `completed` or `cancelled`, and a select still works.
12. A second `complete_booking` call returns with no error and no change.
13. `anon` gets `42501` on execute.
14. The success path writes the expected rows, including the notification row with an ids-only payload.
