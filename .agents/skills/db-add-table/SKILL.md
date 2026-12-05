---
name: db-add-table
description: Create a PeerConnect database table end to end. Use for "create table", "add table", "new migration", "new column", "enable RLS", "RLS policy", "grant", "revoke", "index", "enum", "publication", "regenerate types", or any of these tables - profiles, subjects, user_subjects, requests, request_subjects, notifications, blocks, availability_templates, availability_slots, bookings, messages, ratings, reports.
---

# db-add-table

Teaches the order of work for one new table: migration, enums, constraints, RLS, grants, indexes, tests, types.
Laws live in `.agents/rules/database-schema.md` (DB-01 to DB-10, DB-15 to DB-19). AGENTS.md N-05, L-10 to L-13 and P-02 also apply.

## Which phase owns which table

| Table | PRD § | Phase |
|---|---|---|
| `profiles`, `subjects`, `user_subjects` | §2 | 1 |
| `requests`, `request_subjects` | §3 | 2 |
| `notifications` | §15 | 2 |
| `availability_templates`, `availability_slots` | §7 | 2 |
| `bookings` | §7, §6, R-01 | 2 |
| `blocks` | §12 | 2 |
| `messages` | §8 | 3 |
| `ratings` | §11 | 4 |
| `reports` | §12 | 4 |

## Steps

1. Read **Current phase** in AGENTS.md. If the table is not in that phase, stop (P-01).
2. Open the PRD section from the table above. Copy the column names, types, defaults and nullability exactly. If the PRD is silent on one, write it in `docs/QUESTIONS.md` (U-05) and leave that detail out.
3. Read `.agents/rules/database-schema.md` in full.
4. Start the local stack: `supabase start`. Never point at the hosted project (SEC-08).
5. Create the file: `supabase migration new create_<table>`. Never edit a migration that is already committed (L-12).
6. Write the header comment: the PRD section and the rule IDs the file implements (C-09).
7. Write the enums the table needs. Use the type names in DB-16 and the values in L-11.
8. Write the table. Apply DB-16 (types), DB-17 (checks and caps), DB-18 (`ON DELETE` on every foreign key).
9. If this is the first table that needs them, write the helpers (skeleton 1). Create each helper after the table it reads and before the policies that call it.
10. In the same file, run `alter table ... enable row level security` (DB-01).
11. In the same file, revoke the default grants, then grant only what the DB-05 table allows. Grant `UPDATE` and `INSERT` by column list.
12. In the same file, write one policy per command, `TO authenticated`, named `<table>_<command>_<actor>` (DB-02). Every policy calls `public.is_active_user()` (DB-04). Write policies on `requests`, `bookings`, `messages`, `ratings`, `reports` and `blocks` also call `public.is_eligible_user()` (N-01).
13. Add the indexes from DB-S02.
14. For `messages` only: add it to the `supabase_realtime` publication. Add no other table (DB-15).
15. If the table needs a trigger or function, load `db-rule-function`.
16. Run `supabase db reset` against the local stack. Fix the file until it applies clean.
17. Load `pgtap-rule-test`. Write the tests in the list below.
18. Regenerate types: `supabase gen types typescript --local > src/types/database.types.ts`. Commit it with the migration (DB-S06).
19. Run `supabase test db`.
20. Load `task-closeout`.

## Skeletons

### 1. Helpers (first migration that needs them)

```sql
-- PRD §2, §12. Implements N-05 (one shared is_suspended check), N-01.
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.is_suspended = false
  );
$$;

create or replace function public.is_eligible_user()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_suspended = false
      and p.age_eligibility_confirmed = true
  );
$$;

revoke execute on function public.is_active_user() from public, anon;
revoke execute on function public.is_eligible_user() from public, anon;
grant execute on function public.is_active_user() to authenticated;
grant execute on function public.is_eligible_user() to authenticated;
```

Create `has_block_between(a uuid, b uuid)` in the `blocks` migration. Same shape: `security definer`, fixed `search_path`, body `select exists (select 1 from public.blocks where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a))`.

### 2. One table with grants and policies (`requests`)

```sql
-- PRD §3. Implements N-05, N-13 (cap trigger is in db-rule-function), R-02, DB-05.
create type public.request_status as enum ('open', 'claimed', 'expired', 'cancelled');

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  description text check (char_length(btrim(description)) between 1 and 2000),
  preferred_times jsonb check (
    jsonb_typeof(preferred_times) = 'array' and jsonb_array_length(preferred_times) <= 10
  ),
  status public.request_status not null default 'open',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days')
);

alter table public.requests enable row level security;

revoke all on public.requests from anon, authenticated;
grant select on public.requests to authenticated;
grant insert (requester_id, description, preferred_times) on public.requests to authenticated;
grant update (status) on public.requests to authenticated;

create policy requests_select_own_or_open on public.requests
  for select to authenticated
  using (
    public.is_active_user()
    and (
      requester_id = (select auth.uid())
      or (status = 'open' and not public.has_block_between(requester_id, (select auth.uid())))
    )
  );

create policy requests_insert_requester on public.requests
  for insert to authenticated
  with check (public.is_eligible_user() and requester_id = (select auth.uid()));

create policy requests_update_cancel_requester on public.requests
  for update to authenticated
  using (public.is_active_user() and requester_id = (select auth.uid()) and status = 'open')
  with check (
    public.is_eligible_user() and requester_id = (select auth.uid()) and status = 'cancelled'
  );

create index requests_status_created_at_idx on public.requests (status, created_at);
create index requests_requester_id_idx on public.requests (requester_id);
```

### 3. Realtime (`messages` only)

```sql
alter publication supabase_realtime add table public.messages;
```

## Traps

- Revoking one column while the table-level `UPDATE` grant stays. It does nothing (DB-08). Revoke the table, then grant columns.
- Supabase grants new tables to `anon` and `authenticated` by default. Skipping the `revoke all` leaves the anon key with access (DB-02).
- An `UPDATE` policy with `USING` but no `WITH CHECK`. The user can point the row at someone else (DB-03).
- A policy that selects from `blocks` or `profiles` directly. RLS applies inside the policy and it can recurse. Call a `security definer` helper (N-05).
- Writing the policies in a later file "to keep the commit small". The table must never exist without RLS (DB-01).
- Editing an applied migration to fix it. Add a new file (L-12).
- Guessing a column's nullability or default when the PRD is silent. Ask (U-01).
- Adding a `DELETE` policy. Only `user_subjects` and `availability_templates` get one (DB-06).
- Adding a table, column or enum value the PRD does not define (L-10, L-11).
- Forgetting to re-verify the L-13 constraint when a migration touches `bookings`, `subjects`, `ratings` or `blocks`.

## Verify before done

- [ ] `supabase db reset` applies every migration with no error.
- [ ] RLS is on, and every policy is `TO authenticated` and calls the helper.
- [ ] No policy contains `using (true)` or `with check (true)`.
- [ ] Column grants match the DB-05 table.
- [ ] `src/types/database.types.ts` is regenerated and staged with the migration.
- [ ] `supabase test db` passes.
- [ ] Nothing was applied to the hosted project (N-23).

**Tests to write** (file `supabase/tests/database/<table>.test.sql`, via `pgtap-rule-test`):

1. `rls_enabled`: `relrowsecurity` is true for the table.
2. `anon_denied`: the `anon` role gets `42501` on select and insert.
3. `suspended_denied`: a suspended user reads zero rows and cannot insert or update.
4. `identity_pin`: an insert with someone else's id in the identity column fails.
5. `protected_columns`: a client `UPDATE` of each column outside the grant fails with `42501`.
6. `constraints_reject`: each `CHECK`, `UNIQUE` and foreign key rejects a bad row.
7. `allowed_path`: one test per policy showing the permitted action works.
8. `ineligible_denied`: a user with `age_eligibility_confirmed = false` cannot write (tables named in N-01).
