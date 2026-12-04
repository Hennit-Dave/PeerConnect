-- Local fake data only (DB-S05). Emails use @example.test.

-- Seed subjects (no auth users required).
insert into public.subjects (name, normalized_name) values
  ('Calculus I', 'calculus i'),
  ('Organic Chemistry', 'organic chemistry'),
  ('Intro to Psychology', 'intro to psychology'),
  ('Data Structures', 'data structures');

-- Fake Vault values for the local scheduled jobs. Never put a real value here.
-- A local scheduled call succeeds only if the untracked local env file sets CRON_SECRET to the
-- same fake value; otherwise the function answers 403.
select vault.create_secret('http://host.docker.internal:54321', 'project_url')
 where not exists (select 1 from vault.secrets where name = 'project_url');
select vault.create_secret('local-dev-secret', 'cron_secret')
 where not exists (select 1 from vault.secrets where name = 'cron_secret');
