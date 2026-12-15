-- Phase 4 closeout. Reads the catalogue, not fixtures, so a new table, policy, grant or function
-- that breaks a rule fails here even if nobody wrote a test for it.
-- Proves L-10, L-11, L-13, N-04, N-05, N-11; DB-01 to DB-06, DB-08, DB-10, DB-12, DB-15.
--
-- Proved elsewhere and not repeated: the client RPC list in public (helper_exposure: catalog_guard),
-- N-10 (sweep_no_shows: n10_only_writer, n10_no_grant, n10_no_job).
begin;
select plan(24);

-- Every policy in public, with its expressions on one line.
create temporary view policies as
  select tablename::text as tbl, policyname::text as policy, cmd, permissive, roles::text as roles,
         regexp_replace(qual, '\s+', ' ', 'g') as using_expr,
         regexp_replace(with_check, '\s+', ' ', 'g') as check_expr
    from pg_policies where schemaname = 'public';

-- Every right a role holds on a table in public, whatever granted it (PUBLIC included).
create function pg_temp.table_rights(p_role text)
returns table (entry text)
language sql
as $$
  select (c.relname || ' ' || r) collate "default"
    from pg_class c
    cross join unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES',
                            'TRIGGER', 'MAINTAIN']) as r
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm', 'f')
     and has_table_privilege(p_role, c.oid, r)
$$;
create function pg_temp.column_rights(p_role text, p_right text)
returns table (entry text)
language sql
as $$
  select (c.relname || ': ' || string_agg(a.attname, ', ' order by a.attname)) collate "default"
    from pg_class c
    join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm', 'f')
     and has_column_privilege(p_role, c.oid, a.attnum, p_right)
   group by c.relname
$$;

-- Tables.
select set_eq(
  $$select relname::text collate "default" from pg_class
     where relnamespace = 'public'::regnamespace and relkind in ('r', 'p', 'v', 'm', 'f')$$,
  array['profiles', 'subjects', 'user_subjects', 'requests', 'request_subjects', 'notifications',
        'availability_templates', 'availability_slots', 'bookings', 'messages', 'ratings',
        'reports', 'blocks'],
  'l10_tables: exactly the 13 tables, and no view or foreign table beside them'
);
select is_empty(
  $$select relname from pg_class
     where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity$$,
  'n05_rls_everywhere: no table has RLS off'
);
-- FORCE is off by design: the SECURITY DEFINER functions run as the owner and write for the client.
select is(
  (select count(*) from pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')
      and (relforcerowsecurity or pg_get_userbyid(relowner) <> 'postgres')),
  0::bigint, 'n05_owner: every table is owned by postgres and none differs on FORCE'
);

-- Policies.
select is_empty(
  $$select tbl, policy from policies
     where using_expr ~* '^\(*true\)*$' or check_expr ~* '^\(*true\)*$'$$,
  'n05_no_open_policy: no USING (true) and no WITH CHECK (true)'
);
select is_empty(
  $$select relname from pg_class c
     where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')
       and not exists (select 1 from policies p where p.tbl = c.relname)$$,
  'db01_policies: every table has a policy'
);
select is_empty(
  $$select tbl, policy from policies
     where permissive <> 'PERMISSIVE' or roles <> '{authenticated}' or cmd = 'ALL'$$,
  'db02_roles: every policy is for one command and for authenticated only'
);
select is_empty(
  $$select tbl, policy from policies
     where (cmd in ('SELECT', 'UPDATE', 'DELETE') and using_expr is null)
        or (cmd in ('INSERT', 'UPDATE') and check_expr is null)$$,
  'db03_both_halves: every update has USING and WITH CHECK, and every insert has a WITH CHECK'
);
-- The helper must come first and be joined with AND, so no OR can go around it.
select is_empty(
  $$select tbl, policy from policies
     cross join lateral unnest(array[using_expr, check_expr]) as expr
     where expr is not null
       and expr !~ '^private\.is_(active|eligible)_user\(\)$'
       and expr !~ '^\(private\.is_(active|eligible)_user\(\) AND '$$,
  'n05_active_user: every half of every policy requires an active user through the shared helper'
);
select results_eq(
  $$select proname::text collate "default" from pg_proc
     where pronamespace = 'private'::regnamespace
       and prosrc ~ 'p\.id = (\(select auth\.uid\(\)\)|caller)\s+and p\.is_suspended = false'
     order by 1$$,
  $$values ('is_active_user'), ('is_eligible_user'), ('require_eligible_user')$$,
  'n05_helpers: the three guards all check is_suspended = false for the caller'
);
select results_eq(
  $$select tbl collate "default" from policies where cmd = 'DELETE' order by 1$$,
  $$values ('availability_templates'), ('blocks'), ('user_subjects')$$,
  'db06_delete: only these three tables have a delete policy'
);

-- Constraints and enums.
select set_eq(
  $$select (i.indrelid::regclass::text || ': ' || string_agg(a.attname, ', ' order by k.ord))
             collate "default"
      from pg_index i
      cross join lateral unnest(i.indkey::int[]) with ordinality as k(attnum, ord)
      join pg_attribute a on a.attrelid = i.indrelid and a.attnum = k.attnum
     where i.indrelid in ('public.bookings'::regclass, 'public.subjects'::regclass,
                          'public.ratings'::regclass, 'public.blocks'::regclass)
       and i.indisunique and not i.indisprimary and i.indisvalid and i.indpred is null
     group by i.indexrelid, i.indrelid$$,
  array['bookings: request_id', 'subjects: normalized_name', 'ratings: booking_id, rater_id',
        'blocks: blocker_id, blocked_id'],
  'l13_unique: the four constraints stand, valid and without a filter'
);
select set_eq(
  $$select (t.typname || ': ' || string_agg(e.enumlabel, ', ' order by e.enumsortorder))
             collate "default"
      from pg_type t join pg_enum e on e.enumtypid = t.oid
     where t.typnamespace = 'public'::regnamespace
     group by t.typname$$,
  array['user_subject_role: tutor, seeking', 'request_status: open, claimed, expired, cancelled',
        'booking_status: confirmed, completed, cancelled, no_show',
        'report_status: open, reviewed, actioned'],
  'l11_enums: exactly four enums with exactly the final values'
);

-- Grants. DB-05 says what a client may write; DB-10 and N-11 what it may not read.
select is_empty(
  $$select * from pg_temp.table_rights('anon')$$,
  'db02_anon_tables: anon holds no right on any table'
);
select is_empty(
  $$select r, c.entry from unnest(array['SELECT', 'INSERT', 'UPDATE', 'REFERENCES']) as r
     cross join lateral pg_temp.column_rights('anon', r) as c$$,
  'db02_anon_columns: nor on any column'
);
-- profiles and bookings are missing on purpose: they are readable by column only.
select set_eq(
  $$select * from pg_temp.table_rights('authenticated')$$,
  array['availability_slots SELECT', 'availability_templates SELECT',
        'availability_templates DELETE', 'blocks SELECT', 'blocks DELETE', 'messages SELECT',
        'notifications SELECT', 'ratings SELECT', 'request_subjects SELECT', 'requests SELECT',
        'subjects SELECT', 'user_subjects SELECT', 'user_subjects DELETE'],
  'db05_table_rights: authenticated holds only these whole-table rights, and no write but a delete'
);
-- Tighter than DB-05: requests and request_subjects take no insert, only create_request (L-14).
select set_eq(
  $$select * from pg_temp.column_rights('authenticated', 'INSERT')$$,
  array['availability_templates: day_of_week, local_end_time, local_start_time, timezone, tutor_id',
        'blocks: blocked_id, blocker_id', 'messages: booking_id, content',
        'ratings: booking_id, comment, ratee_id, stars',
        'reports: booking_id, reason, reported_user_id', 'subjects: name, normalized_name',
        'user_subjects: role, subject_id, user_id'],
  'db05_insert_columns: the only columns a client can insert'
);
-- Beyond the DB-05 table, both approved by Dave in docs/QUESTIONS.md: profiles.timezone (3A) and
-- messages.read_at (3B). is_suspended, avg_rating, rating_count and policy_accepted_at are absent
-- (N-04), and so are bookings, ratings and reports.
select set_eq(
  $$select * from pg_temp.column_rights('authenticated', 'UPDATE')$$,
  array['availability_templates: day_of_week, local_end_time, local_start_time, timezone',
        'messages: read_at', 'notifications: read_at',
        'profiles: age_eligibility_confirmed, bio, full_name, school_name, timezone',
        'requests: status'],
  'db05_update_columns: the only columns a client can update'
);
select is_empty(
  $$select * from pg_temp.column_rights('authenticated', 'REFERENCES')$$,
  'db05_no_references: a client can point no foreign key at a table'
);
select set_eq(
  $$select entry from pg_temp.column_rights('authenticated', 'SELECT')
     where entry ~ '^(profiles|bookings|reports):'$$,
  array['profiles: avg_rating, bio, full_name, id, rating_count, school_name',
        'bookings: created_at, id, request_id, requester_id, reschedule_count, scheduled_end_utc, scheduled_start_utc, status, tutor_id'],
  'db10_read_columns: suspension, eligibility, time zone, room URL and reports are not readable'
);

-- Functions.
select is_empty(
  $$select p.oid::regprocedure from pg_proc p
     where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
       and not exists (select 1 from unnest(p.proconfig) as c where c like 'search\_path=%')$$,
  'db12_search_path: every function in public and private has a fixed search_path'
);
select is_empty(
  $$select p.oid::regprocedure from pg_proc p
     where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
       and (has_function_privilege('anon', p.oid, 'EXECUTE')
            or has_function_privilege('public', p.oid, 'EXECUTE'))$$,
  'db12_anon: neither anon nor PUBLIC can execute any of them'
);
-- The policies run these as the caller. PostgREST does not serve the private schema.
select results_eq(
  $$select proname::text collate "default" from pg_proc
     where pronamespace = 'private'::regnamespace
       and has_function_privilege('authenticated', oid, 'EXECUTE')
     order by 1$$,
  $$values ('has_block_between'), ('is_active_user'), ('is_eligible_user'), ('is_profile_active'),
           ('require_eligible_user')$$,
  'db12_private: authenticated can execute only the five policy helpers in private'
);
-- get_own_eligibility is the exception: the eligibility gate needs an answer before the person is
-- eligible, and it returns the caller's own two values only.
select results_eq(
  $$select proname::text collate "default" from pg_proc
     where pronamespace = 'public'::regnamespace
       and has_function_privilege('authenticated', oid, 'EXECUTE')
       and (not prosecdef or prosrc !~ 'private\.require_eligible_user\(\)')$$,
  $$values ('get_own_eligibility')$$,
  'n05_rpc_guard: every other client function starts from require_eligible_user'
);

-- Realtime.
select results_eq(
  $$select (schemaname || '.' || tablename) collate "default" from pg_publication_tables
     where pubname = 'supabase_realtime'$$,
  $$values ('public.messages')$$,
  'db15_realtime: messages is the only published table'
);

select * from finish();
rollback;
