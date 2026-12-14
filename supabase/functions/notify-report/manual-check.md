# notify-report: manual check (local only)

A repeatable check that one report sends one Slack message with ids only (D-03, R-13). It runs
against the local stack and a stub server, never against Slack. No real webhook URL is needed.

## 1. A stub in place of Slack

In its own terminal, outside the repository:

```sh
node -e "require('http').createServer((q,s)=>{let b='';q.on('data',c=>b+=c).on('end',()=>{console.log(q.method,b);s.end('ok')})}).listen(9911)"
```

## 2. Throwaway values

`supabase functions serve` needs an untracked env file: `supabase/.env.local`, or any file outside
the repository. Two lines matter here:

```
CRON_SECRET=<the same value as the local Vault secret cron_secret>
REPORT_SLACK_WEBHOOK_URL=http://host.docker.internal:9911/services/throwaway
```

```sh
supabase migration up
supabase functions serve --env-file supabase/.env.local
```

## 3. Access

```sh
U=http://127.0.0.1:54321/functions/v1/notify-report
CRON_SECRET=$(psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -tAc \
  "select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'")
B='{"report_id":"6f1c2b1e-3d4a-4b5c-8d9e-0a1b2c3d4e5f","reporter_id":"11111111-2222-4333-8444-555555555555","reported_user_id":"66666666-7777-4888-9999-aaaaaaaaaaaa","booking_id":null}'
curl -s -w ' [%{http_code}]\n' -X POST -d "$B" $U                                  # forbidden [403]
curl -s -w ' [%{http_code}]\n' -X POST -H 'x-cron-secret: wrong' -d "$B" $U        # forbidden [403]
curl -s -w ' [%{http_code}]\n' -H "x-cron-secret: $CRON_SECRET" $U                 # method not allowed [405]
curl -s -w ' [%{http_code}]\n' -X POST -H "x-cron-secret: $CRON_SECRET" -d '{}' $U # bad request [400]
curl -s -w ' [%{http_code}]\n' -X POST -H "x-cron-secret: $CRON_SECRET" -d "$B" $U # {"status":"sent"} [200]
```

The stub prints one line for the last call only.

## 4. A real report

Sign in locally, open another person's profile, press Report and send a reason. The stub prints one
more line: "New PeerConnect report" and the ids, with `Booking: none`. The reason is not in it. From
`/bookings/<id>`, the line has that booking id.

## 5. The alert fails, the report stays

Stop the stub and send another report. The app still says "Report sent.". The function log shows
`notify_report_slack_failed` with the report id and no URL, and the row is in `public.reports`.

## Hosted project (Dave only)

Create the incoming webhook in Slack, then set `REPORT_SLACK_WEBHOOK_URL` in Supabase, Edge
Functions, Secrets. Until it is set, reports are saved and the log says `notify_report_not_configured`.
