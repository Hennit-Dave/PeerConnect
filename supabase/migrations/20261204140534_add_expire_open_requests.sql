-- PRD §3. Implements R-03, DB-12, CS-S16.
-- Called daily by the expire-requests Edge Function. The guard sits in the WHERE,
-- so a second run changes nothing and claimed or cancelled requests are never touched.

create or replace function public.expire_open_requests()
returns integer
language sql
security definer
set search_path = public, pg_temp
as $$
  with expired as (
    update public.requests r
       set status = 'expired'
     where r.status = 'open'
       and r.expires_at < now()
    returning 1
  )
  select count(*)::integer from expired;
$$;

revoke execute on function public.expire_open_requests() from public, anon, authenticated;
grant execute on function public.expire_open_requests() to service_role;
