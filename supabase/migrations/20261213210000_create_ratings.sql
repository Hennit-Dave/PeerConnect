-- PRD §11, §15. Implements L-10, L-13, N-01, N-04, N-05, N-11, N-14;
-- DB-01 to DB-06, DB-12, DB-16 to DB-18, DB-S02, DB-S03; SEC-02.
--
-- Blocks are deliberately not checked. A refusal because of a block would tell the blocked
-- person that they were blocked, which no policy may do (R-12). A rating after a block is
-- allowed: the session took place.

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete restrict,
  -- Filled from the session, as in messages.sender_id. Clients have no grant on it (SEC-02).
  rater_id uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  ratee_id uuid not null references public.profiles (id) on delete restrict,
  stars smallint not null,
  comment text,
  created_at timestamptz not null default now(),
  constraint ratings_booking_id_rater_id_key unique (booking_id, rater_id),
  constraint ratings_stars_range check (stars between 1 and 5),
  constraint ratings_comment_length
    check (comment is null or (char_length(comment) <= 1000 and comment ~ '\S')),
  constraint ratings_other_person check (rater_id <> ratee_id)
);

-- booking_id is already covered by the unique index, which starts with it.
create index ratings_rater_id_idx on public.ratings (rater_id);
create index ratings_ratee_id_idx on public.ratings (ratee_id);

alter table public.ratings enable row level security;

-- No UPDATE or DELETE for anyone: the PRD defines neither (DB-05, DB-06).
revoke all on public.ratings from anon, authenticated;
grant select, insert (booking_id, ratee_id, stars, comment)
  on public.ratings to authenticated;

create policy ratings_select_participant on public.ratings
  for select to authenticated
  using (
    private.is_active_user()
    and exists (
      select 1
      from public.bookings b
      where b.id = ratings.booking_id
        and (select auth.uid()) in (b.requester_id, b.tutor_id)
    )
  );

create policy ratings_insert_participant on public.ratings
  for insert to authenticated
  with check (
    private.is_active_user()
    and private.is_eligible_user()
    and rater_id = (select auth.uid())
    and exists (
      select 1
      from public.bookings b
      where b.id = ratings.booking_id
        and b.status = 'completed'
        and (
          (b.requester_id = ratings.rater_id and b.tutor_id = ratings.ratee_id)
          or (b.tutor_id = ratings.rater_id and b.requester_id = ratings.ratee_id)
        )
    )
  );

-- Recalculates the ratee's public average and count from the table (N-14, DB-S03). Security
-- definer, because clients cannot write these two columns (N-04).
create function private.recalculate_profile_rating()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Two people can rate the same person at once. Without this lock each transaction would
  -- count only its own new row, and the later commit would store a total that is one short.
  perform 1 from public.profiles p where p.id = new.ratee_id for no key update;

  update public.profiles p
     set avg_rating = totals.average,
         rating_count = totals.total
    from (
      select round(avg(r.stars), 2) as average, count(*)::integer as total
      from public.ratings r
      where r.ratee_id = new.ratee_id
    ) as totals
   where p.id = new.ratee_id;

  return null;
end;
$$;

revoke execute on function private.recalculate_profile_rating() from public, anon, authenticated;

create trigger ratings_after_insert_recalculate
  after insert on public.ratings
  for each row
  execute function private.recalculate_profile_rating();

-- Tells the ratee that a rating came in. Ids only: never the stars or the comment (DB-17).
create function private.notify_rating_received()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.notifications (user_id, type, payload)
  values (
    new.ratee_id,
    'rating_received',
    jsonb_build_object('booking_id', new.booking_id)
  );
  return null;
end;
$$;

revoke execute on function private.notify_rating_received() from public, anon, authenticated;

create trigger ratings_after_insert_notify
  after insert on public.ratings
  for each row
  execute function private.notify_rating_received();
