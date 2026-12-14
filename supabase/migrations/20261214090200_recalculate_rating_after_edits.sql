-- PRD §11. Implements N-04, N-14, L-12; DB-06, DB-12, DB-S03; C-08.
--
-- Why: the developer may correct or remove a rating in the Supabase table editor. The average
-- and the count must follow (Dave, 2026-12-14). Clients still cannot update or delete a rating.
--
-- L-13 re-verified: UNIQUE (booking_id, rater_id) on ratings is not touched.

-- The one calculation, from the table. With no ratings left it gives what a new profile has:
-- a NULL average and a count of 0.
create function private.recalculate_rating_totals(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Two people can rate the same person at once. Without this lock each transaction would
  -- count only its own new row, and the later commit would store a total that is one short.
  perform 1 from public.profiles p where p.id = p_user_id for no key update;

  update public.profiles p
     set avg_rating = totals.average,
         rating_count = totals.total
    from (
      select round(avg(r.stars), 2) as average, count(*)::integer as total
      from public.ratings r
      where r.ratee_id = p_user_id
    ) as totals
   where p.id = p_user_id;
end;
$$;

revoke execute on function private.recalculate_rating_totals(uuid) from public, anon, authenticated;

-- Same name and signature as in 20261213210000, so the insert trigger keeps using it.
create or replace function private.recalculate_profile_rating()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ratee uuid;
begin
  if tg_op = 'INSERT' then
    perform private.recalculate_rating_totals(new.ratee_id);
  elsif tg_op = 'DELETE' then
    perform private.recalculate_rating_totals(old.ratee_id);
  else
    -- Both people when the ratee changed. In id order, so two edits cannot deadlock.
    for v_ratee in
      select distinct u.id from unnest(array[old.ratee_id, new.ratee_id]) as u (id) order by u.id
    loop
      perform private.recalculate_rating_totals(v_ratee);
    end loop;
  end if;
  return null;
end;
$$;

revoke execute on function private.recalculate_profile_rating() from public, anon, authenticated;

create trigger ratings_after_update_recalculate
  after update on public.ratings
  for each row
  when (old.stars is distinct from new.stars or old.ratee_id is distinct from new.ratee_id)
  execute function private.recalculate_profile_rating();

create trigger ratings_after_delete_recalculate
  after delete on public.ratings
  for each row
  execute function private.recalculate_profile_rating();
