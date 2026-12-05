-- PRD §3, §5. Implements N-01, N-05, N-08, N-13, R-02, L-11; DB-01 to DB-05, DB-12, DB-16 to DB-18.

create type public.request_status as enum ('open', 'claimed', 'expired', 'cancelled');

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  description text not null
    check (char_length(btrim(description)) between 1 and 2000),
  preferred_times jsonb not null default '[]'::jsonb
    check (jsonb_typeof(preferred_times) = 'array' and jsonb_array_length(preferred_times) <= 10),
  status public.request_status not null default 'open',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days')
);

create index requests_status_created_at_idx on public.requests (status, created_at);
create index requests_requester_id_idx on public.requests (requester_id);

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

-- R-02: requester may cancel their own open request only; never cancel claimed directly.
create policy requests_update_cancel_requester on public.requests
  for update to authenticated
  using (public.is_active_user() and requester_id = (select auth.uid()) and status = 'open')
  with check (
    public.is_eligible_user()
    and requester_id = (select auth.uid())
    and status = 'cancelled'
  );

-- N-13: enforce 5-open-request cap under concurrency (per-user advisory lock) and server expires_at.
create or replace function public.enforce_request_insert_rules()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  new.created_at := coalesce(new.created_at, now());
  new.expires_at := new.created_at + interval '7 days';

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

revoke execute on function public.enforce_request_insert_rules() from public, anon, authenticated;

create trigger requests_rules_before_insert
  before insert on public.requests
  for each row execute function public.enforce_request_insert_rules();
