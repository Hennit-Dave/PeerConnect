# sweep-no-shows: manual check (local only)

A repeatable check that a missed session becomes `no_show` and nothing else does (D-03, N-10). It
runs against the local stack only. The rule itself is proved in
`supabase/tests/database/sweep_no_shows.test.sql`; this checks the secret and the way there.

The sweep covers every booking in the local database, so your own old `confirmed` bookings are
marked too. Note their ids first if you want them back:

```sh
DB=postgresql://postgres:postgres@127.0.0.1:54322/postgres
psql $DB -c "select id from public.bookings
  where status = 'confirmed' and scheduled_end_utc < now() - interval '1 hour'"
```

## 1. Start the function

It needs one value, in an untracked env file outside the repository:

```sh
ENV_FILE=$(mktemp)
echo "CRON_SECRET=$(psql $DB -tAc \
  "select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'")" > "$ENV_FILE"
supabase migration up --local
supabase functions serve --env-file "$ENV_FILE"
```

## 2. Bookings to sweep

Locally, give three `confirmed` bookings an end 61 minutes ago, an end 50 minutes ago, and NULL times:

```sql
update public.bookings
   set scheduled_start_utc = now() - interval '121 minutes',
       scheduled_end_utc = now() - interval '61 minutes'
 where id = '<booking id>';
```

## 3. Access and effect

In a second terminal, with the same `DB` and `ENV_FILE`:

```sh
U=http://127.0.0.1:54321/functions/v1/sweep-no-shows
CRON_SECRET=$(cut -d= -f2- "$ENV_FILE")
curl -s -w ' [%{http_code}]\n' -X POST $U                                    # forbidden [403]
curl -s -w ' [%{http_code}]\n' -X POST -H 'x-cron-secret: wrong' $U          # forbidden [403]
curl -s -w ' [%{http_code}]\n' -H "x-cron-secret: $CRON_SECRET" $U           # method not allowed [405]
curl -s -w ' [%{http_code}]\n' -X POST -H "x-cron-secret: $CRON_SECRET" $U   # {"swept":1} [200]
curl -s -w ' [%{http_code}]\n' -X POST -H "x-cron-secret: $CRON_SECRET" $U   # {"swept":0} [200]
```

The first number also counts your own old bookings. The booking that ended 61 minutes ago is now
`no_show`. The other two are still `confirmed`.

## 4. The way the job calls it

```sql
select private.invoke_edge_function('sweep-no-shows');                       -- a request id
select status_code, content from net._http_response order by id desc limit 1; -- 200, {"swept":0}
```

## 5. Clean up

Put the bookings back or delete them, stop the function, and `rm "$ENV_FILE"`.
