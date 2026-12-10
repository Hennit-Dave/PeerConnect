# create-video-room: manual check (local only)

A repeatable check that a real Digital Samba room is made for a booking (D-03). It runs against
the local stack only. No step prints the room URL, the team id or the developer key.

## 1. Secrets (Dave, once)

`supabase/.env.local` is untracked. It needs three lines; nobody else opens it:

```
CRON_SECRET=<the same value as the local Vault secret cron_secret>
DIGITAL_SAMBA_TEAM_ID=<team id>
DIGITAL_SAMBA_DEVELOPER_KEY=<developer key>
```

## 2. Start the function

```sh
supabase migration up --local
supabase functions serve --env-file supabase/.env.local
```

## 3. Refusals (no provider call)

```sh
U=http://127.0.0.1:54321/functions/v1/create-video-room
CRON_SECRET=$(psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -tAc \
  "select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'")
curl -s -w ' [%{http_code}]\n' -X POST -d '{"booking_id":"00000000-0000-0000-0000-0000000fffff"}' $U
# forbidden [403]
curl -s -w ' [%{http_code}]\n' -H "x-cron-secret: $CRON_SECRET" $U
# method not allowed [405]
curl -s -w ' [%{http_code}]\n' -X POST -H "x-cron-secret: $CRON_SECRET" -d '{"booking_id":"nope"}' $U
# bad request [400]
```

## 4. A real room

Sign in locally as a requester and pick a time on `/requests/<id>/book`. The trigger asks for
the room. Then, in `psql`, with the booking id:

```sql
select status_code from net._http_response order by id desc limit 1;      -- 200
select daily_room_url is not null as has_room
  from public.bookings where id = '<booking id>';                         -- true
```

In the Digital Samba dashboard, Rooms shows one new room. Open its settings and confirm:
maximum participants 2, recordings off, transcription off, restreaming off.

## 5. Idempotent

```sh
curl -s -X POST -H "x-cron-secret: $CRON_SECRET" -H 'Content-Type: application/json' \
  -d '{"booking_id":"<booking id>"}' $U
# {"status":"skipped"}, and the dashboard still shows one room
```

## 6. Clean up

Delete the test room in the Digital Samba dashboard.
