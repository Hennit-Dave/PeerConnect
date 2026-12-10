---
name: edge-function-job
description: Build a PeerConnect Edge Function or scheduled job. Use for "Edge Function", "supabase functions new", "Deno", "pg_cron", "pg_net", "cron.schedule", "net.http_post", "Vault", "x-cron-secret", "CRON_SECRET", "service role", "materialize-availability", "expire-requests", "sweep-no-shows", "notify-matching-tutors", "create-video-room", "notify-report", "limit-chat-rate", "nightly job", "hourly job", "webhook".
---

# edge-function-job

Teaches how to build one of the seven Edge Functions in AGENTS.md L-14 and the schedule that calls it.
Laws live in `.agents/rules/security.md` (SEC-05, SEC-09, SEC-10, SEC-15) and `.agents/rules/database-schema.md` (DB-12, DB-13, DB-14). AGENTS.md R-03, B-01, B-05 and N-23 also apply.

## The seven functions

| Function | Phase | Called by | Work | PRD |
|---|---|---|---|---|
| `materialize-availability` | 2 | `pg_cron`, nightly | Turn templates into UTC slots for 14 days | §7 |
| `expire-requests` | 2 | `pg_cron`, daily | `open` requests past `expires_at` become `expired` | §3 |
| `notify-matching-tutors` | 2 | database trigger | Insert `matching_request` notifications | §4, N-08 |
| `create-video-room` | 3 | database trigger (DB-13) | Create a room, store `daily_room_url` | §9, SEC-15 |
| `sweep-no-shows` | 4 | `pg_cron`, hourly | `confirmed` bookings 1 hour past end become `no_show` | §10, N-10 |
| `notify-report` | 4 | database trigger on `reports` | Alert the developer | §12, N-19 |
| `limit-chat-rate` | 3 | database trigger | Build as the trigger in `db-rule-function` skeleton 5. Write no Edge Function | §8, N-12 |

## Steps

1. Confirm the function is in the current phase (P-01). Read its PRD section.
2. Read `.agents/rules/security.md` and `.agents/rules/database-schema.md` in full.
3. Before any scheduler work, check AGENTS.md O-01. If Dave has not confirmed that `pg_cron` and `pg_net` are enabled, ask in the U-05 format and stop on the schedule. Build the function itself meanwhile.
4. Create the function: `supabase functions new <name>`.
5. Turn off JWT verification for a function that `pg_cron` or a trigger calls. In `supabase/config.toml`:
   ```toml
   [functions.<name>]
   verify_jwt = false
   ```
   The shared secret is the guard instead (SEC-09). Never leave such a function open with no secret check.
6. Write the secret check as the first lines of the handler (skeleton 1). Return 403 before reading the body.
7. Read env values with `requireEnv` (skeleton 1). Never use `!` and never log a value (C-01, SEC-07).
8. Create the service-role client inside the handler. Only the functions in L-14 may do this, and only here (N-05, SEC-10).
9. Validate the body as strictly as a public endpoint would: check the shape and that each id is a UUID. Reject anything else with 400.
10. Do one idempotent action. A second run must change nothing more (CS-S16). The guard goes in the `WHERE`, for example `where status = 'open'`.
11. Handle `error` on every call. On failure, log the event name and `error.code` only, then return 500 (C-06, SEC-06, SEC-07).
12. Write the schedule or trigger as a **new migration** (skeleton 4). Call `private.invoke_edge_function('<name>')`. Never write `net.http_post` inline with the secret in its headers (SEC-07). No value goes in the file.
13. For the video call (Digital Samba, R-10), open its current REST documentation first and copy the property names from it. Do not write them from memory (SEC-15). Apply the SEC-15 settings: max 2 participants, recording, transcription and live streaming off, a provider-generated name that is not guessable.
14. For `create-video-room`, Dave confirmed the DB-13 approach on 2026-12-09 (`docs/QUESTIONS.md`). Build the database trigger as DB-13 says.
15. Run the function locally and run the curl matrix (below). Paste the output into the report.
16. Add a Deno test for any pure helper: `deno test` in the folder that holds it (`_shared/` for the guard).
17. Never run `supabase functions deploy`, `supabase db push` or `supabase secrets set` against the hosted project (N-23). Dave does that.
18. Load `task-closeout`.

## Skeletons

### 1. Shared guard and handler start (every function)

The two helpers live once, in `supabase/functions/_shared/guard.ts` (listed in the AGENTS.md layout). Never copy them into a function folder (C-08).

```ts
// supabase/functions/_shared/guard.ts
export function requireEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`missing_env:${name}`);
  return value;
}

// Constant-time compare, so response time never leaks the secret.
export function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  }
  return diff === 0;
}
```

```ts
// supabase/functions/<name>/index.ts
import { createClient } from 'npm:@supabase/supabase-js@2';

import { requireEnv, safeEqual } from '../_shared/guard.ts';

Deno.serve(async (req) => {
  const sent = req.headers.get('x-cron-secret') ?? '';
  if (!safeEqual(sent, requireEnv('CRON_SECRET'))) {
    return new Response('forbidden', { status: 403 });
  }

  const supabase = createClient(
    requireEnv('SUPABASE_URL'),
    requireEnv('SUPABASE_SERVICE_ROLE_KEY'),
  );

  // ...one idempotent action (skeleton 2 or 3)
});
```

### 2. `sweep-no-shows` action (N-10)

```ts
const NO_SHOW_GRACE_MS = 60 * 60 * 1000; // PRD §10: more than 1 hour past scheduled_end_utc

const cutoff = new Date(Date.now() - NO_SHOW_GRACE_MS).toISOString();
const { data, error } = await supabase
  .from('bookings')
  .update({ status: 'no_show' })
  .eq('status', 'confirmed')
  .not('scheduled_end_utc', 'is', null) // R-01: never touch a booking that has no time yet
  .lt('scheduled_end_utc', cutoff)
  .select('id');

if (error) {
  console.error('sweep_no_shows_failed', error.code);
  return new Response('error', { status: 500 });
}
return Response.json({ updated: data.length });
```

`expire-requests` has the same shape: `.update({ status: 'expired' }).eq('status', 'open').lt('expires_at', new Date().toISOString())`.

### 3. `materialize-availability`: convert in SQL, never in TypeScript

B-07 bans time conversion outside `src/lib/time`. N-20 keeps stored times in UTC. Do the zone conversion in Postgres with `AT TIME ZONE`, which handles daylight saving. The function calls one helper:

```ts
const { data, error } = await supabase.rpc('materialize_availability_slots');
```

```sql
-- PRD §7. Implements N-20. Callable by service_role only (DB-12).
create or replace function public.materialize_availability_slots()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  inserted integer;
begin
  with candidates as (
    select
      t.tutor_id,
      (((now() at time zone t.timezone)::date + g.n) + t.local_start_time) at time zone t.timezone as start_utc,
      (((now() at time zone t.timezone)::date + g.n) + t.local_end_time)   at time zone t.timezone as end_utc
    from public.availability_templates t
    cross join generate_series(0, 14) as g(n)
    where extract(dow from ((now() at time zone t.timezone)::date + g.n))::int = t.day_of_week
  ), ins as (
    insert into public.availability_slots (tutor_id, start_utc, end_utc)
    select c.tutor_id, c.start_utc, c.end_utc
    from candidates c
    where c.start_utc > now()
      and c.start_utc < now() + interval '14 days'
      and not exists (
        select 1 from public.availability_slots s
        where s.tutor_id = c.tutor_id and s.start_utc = c.start_utc
      )
    returning 1
  )
  select count(*) into inserted from ins;
  return inserted;
end;
$$;

revoke execute on function public.materialize_availability_slots() from public, anon, authenticated;
grant execute on function public.materialize_availability_slots() to service_role;
```

### 4. Schedule migration (R-03)

Every job and trigger calls `private.invoke_edge_function`, created in `20261204204042`. It reads `project_url` and `cron_secret` from Vault, checks both are set, and raises only fixed messages (`unknown_function`, `cron_not_configured`, `cron_call_failed`). Do not build the HTTP call inline. An inline `net.http_post` with a missing Vault value makes Postgres echo the request headers, including the start of the cron secret, into `cron.job_run_details` and the database log (SEC-07).

```sql
-- PRD §3, §7, §10. Implements R-03. The secret is read from Vault inside the function. No value is stored here.
select cron.schedule(
  'sweep-no-shows-hourly',
  '0 * * * *',
  $$select private.invoke_edge_function('sweep-no-shows')$$
);
```

Cron times are UTC. Existing jobs: `materialize-availability-nightly` at `'0 3 * * *'`, `expire-requests-daily` at `'30 3 * * *'`. To change or remove a job, write a new migration that calls `select cron.unschedule('<job name>')` (L-12).

**The function has an allow-list.** Today it accepts only `materialize-availability` and `expire-requests`. A new function name (`sweep-no-shows`, and any other) needs a **new migration** that replaces `private.invoke_edge_function` with the name added. In that migration:

- Keep `security definer`, `set search_path = ''`, the fixed error messages and the `when others` handler.
- Re-run `revoke execute ... from public, anon, authenticated` after the replace.
- Add a pgTAP case that the new name works and an unlisted name raises `unknown_function`.

For a trigger-called function (`notify-matching-tutors`, `create-video-room`, `notify-report`), the body must carry the row id, and the helper today sends `'{}'`. Extend it in a new migration with an optional `p_body jsonb default '{}'::jsonb`. Drop the old one-argument signature in the same migration so no second overload stays callable, and repeat the revoke on the new signature. Then call it from a trigger function. Follow `db-rule-function` for the function shape. The trigger passes only the row id, never a secret.

For local runs, put fake Vault values in `supabase/seed.sql` (DB-S05) and the same `CRON_SECRET` in the untracked `supabase/.env.local` (SEC-05):

```sql
select vault.create_secret('http://host.docker.internal:54321', 'project_url');
select vault.create_secret('local-dev-secret', 'cron_secret');
```

If the Vault or the extension is missing locally, stop and ask (DB-14, U-01).

### 5. `notify-matching-tutors` exclusions (N-08)

Build the tutor list on the server. Drop these before you insert any notification:

- the requester,
- anyone with a `blocks` row with the requester, in either direction,
- anyone with `is_suspended = true`.

Insert `type = 'matching_request'` with `payload = {"request_id": "<id>"}`. Before inserting, skip a user who already has that notification for that request, so a second run adds nothing.

### 6. `notify-report` message (N-19)

Send the developer the report id and the time. Never send the reason text, names or emails (SEC-07). Read the destination URL from `requireEnv('DEVELOPER_ALERT_WEBHOOK_URL')`. Dave reads the row in the table editor.

## Curl matrix (paste the output in the report)

```bash
supabase functions serve --env-file supabase/.env.local

curl -i -X POST http://127.0.0.1:54321/functions/v1/<name>
curl -i -X POST http://127.0.0.1:54321/functions/v1/<name> -H 'x-cron-secret: wrong'
curl -i -X POST http://127.0.0.1:54321/functions/v1/<name> -H 'x-cron-secret: local-dev-secret'
curl -i -X POST http://127.0.0.1:54321/functions/v1/<name> -H 'x-cron-secret: local-dev-secret'
```

Expect 403, 403, 200 with the effect, then 200 with no further change.

## Traps

- Authenticating with the anon key. It is public and never enough (SEC-09).
- A plain `===` compare of the secret. Use `safeEqual`.
- Putting the service-role key, the Digital Samba developer key or the cron secret in a migration, a `NEXT_PUBLIC_*` variable, or any tracked file (N-17, SEC-05).
- Calling `net.http_post` inline in a cron command or trigger. It leaks the secret when a Vault value is missing (SEC-07). Use `private.invoke_edge_function`.
- Scheduling with Vercel Cron. Hobby allows once a day only (L-02, R-03).
- Time conversion with `Intl` or `toLocaleString` in the function (B-07). Use SQL.
- Storing a local time. Persist UTC only (N-20).
- Building the video room name from a booking id or a name (SEC-15).
- Setting `no_show` from anything but `sweep-no-shows`, or touching a booking whose times are NULL (N-10, R-01).
- Adding an inbound video-provider webhook. The MVP has none (SEC-09, R-06).
- An action that is not safe to run twice. The scheduler can fire twice (CS-S16).
- Importing from `src/`. Functions and `src/` never import each other (B-05).
- Editing an old migration to change a cron time. Add a migration that unschedules and reschedules (L-12).
- Deploying, pushing migrations or setting secrets on the hosted project (N-23). A paused free project also stops every job, which is why Phase 5 wakes it before a demo.
- Splitting a template window into shorter slots. The PRD does not say to. Write one row per window and ask Dave in `docs/QUESTIONS.md`.

## Verify before done

- [ ] `verify_jwt = false` is set only for functions called by cron or a trigger, and each checks `x-cron-secret` first.
- [ ] No secret value exists in any tracked file.
- [ ] The curl matrix shows 403, 403, 200, then no change on the second run.
- [ ] The schedule is in a new migration and calls `private.invoke_edge_function`. The function name is on its allow-list, added by a new migration.
- [ ] The action is idempotent and has its guard in the `WHERE`.
- [ ] Nothing was deployed or applied to the hosted project.

**Tests to write:**

1. The curl matrix above, with output saved in the report (the repeatable manual check D-03 allows).
2. A Deno test for each pure helper (`safeEqual` accepts equal strings and rejects unequal strings of the same and of different length).
3. A pgTAP test (via `pgtap-rule-test`) for `materialize_availability_slots`: a template produces slots at the right UTC time across a daylight-saving change, and a second call inserts zero rows.
4. A pgTAP test that `anon` and `authenticated` get `42501` when they execute `materialize_availability_slots`.
5. A written, repeatable check for the sweep rule (an Edge Function is not testable in pgTAP). Seed three `confirmed` bookings in `supabase/seed.sql`: one 61 minutes past end, one 59 minutes past, one with NULL times. Run the function, then query the statuses. Expect `no_show`, `confirmed`, `confirmed`. Save the query output in the report.
