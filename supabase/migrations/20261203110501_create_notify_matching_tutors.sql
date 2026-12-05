-- PRD §4. Implements N-05, N-08, N-19, L-12, DB-12, DB-17 (Dave chose DB function over Edge Function on 2026-12-03).
-- Inserts one matching_request notification per active, unblocked tutor matching any subject on the request.

create or replace function private.notify_matching_tutors(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_requester uuid;
begin
  select r.requester_id into v_requester
  from public.requests r
  where r.id = p_request_id;

  if v_requester is null then
    return;
  end if;

  insert into public.notifications (user_id, type, payload)
  select distinct
         us.user_id,
         'matching_request',
         jsonb_build_object('request_id', p_request_id)
  from public.request_subjects rs
  join public.user_subjects us
    on us.subject_id = rs.subject_id
   and us.role = 'tutor'
  where rs.request_id = p_request_id
    and us.user_id <> v_requester
    and private.is_profile_active(us.user_id)
    and not private.has_block_between(us.user_id, v_requester);
end;
$$;

revoke execute on function private.notify_matching_tutors(uuid) from public, anon, authenticated;
