-- PRD §12 (Phase 2 dependency for §4, §5, §6). Implements N-01, N-05, N-08, L-13; DB-01 to DB-05, DB-12, DB-16, DB-18.

create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (blocker_id <> blocked_id),
  unique (blocker_id, blocked_id)
);

create index blocks_blocker_id_idx on public.blocks (blocker_id);
create index blocks_blocked_id_idx on public.blocks (blocked_id);

alter table public.blocks enable row level security;

revoke all on public.blocks from anon, authenticated;
grant select on public.blocks to authenticated;
grant insert (blocker_id, blocked_id) on public.blocks to authenticated;

-- A blocked user must never learn they were blocked through any policy.
create policy blocks_select_blocker on public.blocks
  for select to authenticated
  using (public.is_active_user() and blocker_id = (select auth.uid()));

create policy blocks_insert_blocker on public.blocks
  for insert to authenticated
  with check (public.is_eligible_user() and blocker_id = (select auth.uid()));

-- Shared bidirectional block check for RLS and database functions (N-05, N-08).
create or replace function public.has_block_between(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.blocks bl
    where (bl.blocker_id = a and bl.blocked_id = b)
       or (bl.blocker_id = b and bl.blocked_id = a)
  );
$$;

revoke execute on function public.has_block_between(uuid, uuid) from public, anon;
grant execute on function public.has_block_between(uuid, uuid) to authenticated;
