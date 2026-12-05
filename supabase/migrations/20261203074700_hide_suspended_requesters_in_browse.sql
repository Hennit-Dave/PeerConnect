-- PRD §5, §12. Implements N-05, N-08, L-12, DB-12 (Dave's decision 2A-2, 2026-12-03).
-- Hides open requests of suspended requesters from other users' browse without policy recursion.

create or replace function public.is_profile_active(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = target_user_id and p.is_suspended = false
  );
$$;

revoke execute on function public.is_profile_active(uuid) from public, anon;
grant execute on function public.is_profile_active(uuid) to authenticated;

alter policy requests_select_own_or_open on public.requests
  using (
    public.is_active_user()
    and (
      requester_id = (select auth.uid())
      or (
        status = 'open'
        and public.is_profile_active(requester_id)
        and not public.has_block_between(requester_id, (select auth.uid()))
      )
    )
  );
