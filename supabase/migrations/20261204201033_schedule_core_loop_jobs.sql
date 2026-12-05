-- PRD §3, §7. Implements R-03, L-12, N-17, B-01; SEC-05, SEC-09, DB-14.
-- Schedules the nightly materialize-availability and the daily expire-requests Edge Functions.
--
-- Each job reads two Vault secrets by name at run time. No URL or secret value is stored here.
--   project_url  the project's base URL
--   cron_secret  the same value as the functions' CRON_SECRET
-- On the hosted project Dave creates both by hand in the SQL editor. Local fakes are in seed.sql.
--
-- Cron times are UTC. 03:00 UTC is 9 or 10 PM US Central, depending on daylight saving.
-- Any hour works for materialization, because each tutor's days are worked out in that tutor's
-- own time zone.
--
-- To change or remove a job, write a new migration that calls cron.unschedule('<job name>')
-- (L-12). Scheduling an existing job name again replaces it, so each name keeps one job.
-- A paused free project stops all jobs, which is why Phase 5 wakes the project before a demo.

-- Already enabled on the hosted project. These create them on a fresh local database.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'materialize-availability-nightly',
  '0 3 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
           || '/functions/v1/materialize-availability',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);

select cron.schedule(
  'expire-requests-daily',
  '30 3 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
           || '/functions/v1/expire-requests',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
