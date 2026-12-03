-- PRD §3, §5. Implements N-05, N-08, L-12 (follows decision 2A-3).
-- Hides open requests past expires_at from other viewers' browse before the daily expiry job runs.

alter policy requests_select_own_or_open on public.requests
  using (
    private.is_active_user()
    and (
      requester_id = (select auth.uid())
      or (
        status = 'open'
        and expires_at > now()
        and private.is_profile_active(requester_id)
        and not private.has_block_between(requester_id, (select auth.uid()))
      )
    )
  );
