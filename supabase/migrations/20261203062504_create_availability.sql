-- PRD §7. Implements N-05, N-09; DB-01 to DB-07, DB-16, DB-18.

create table public.availability_templates (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  local_start_time time not null,
  local_end_time time not null,
  timezone text not null check (char_length(btrim(timezone)) between 1 and 100),
  check (local_end_time > local_start_time)
);

create index availability_templates_tutor_id_idx on public.availability_templates (tutor_id);

alter table public.availability_templates enable row level security;

revoke all on public.availability_templates from anon, authenticated;
grant select on public.availability_templates to authenticated;
grant insert (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
  on public.availability_templates to authenticated;
grant update (day_of_week, local_start_time, local_end_time, timezone)
  on public.availability_templates to authenticated;
grant delete on public.availability_templates to authenticated;

create policy availability_templates_select_owner on public.availability_templates
  for select to authenticated
  using (public.is_active_user() and tutor_id = (select auth.uid()));

create policy availability_templates_insert_owner on public.availability_templates
  for insert to authenticated
  with check (public.is_active_user() and tutor_id = (select auth.uid()));

create policy availability_templates_update_owner on public.availability_templates
  for update to authenticated
  using (public.is_active_user() and tutor_id = (select auth.uid()))
  with check (public.is_active_user() and tutor_id = (select auth.uid()));

create policy availability_templates_delete_owner on public.availability_templates
  for delete to authenticated
  using (public.is_active_user() and tutor_id = (select auth.uid()));

create table public.availability_slots (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  start_utc timestamptz not null,
  end_utc timestamptz not null,
  is_booked boolean not null default false,
  check (end_utc > start_utc)
);

create index availability_slots_tutor_open_idx
  on public.availability_slots (tutor_id, start_utc)
  where not is_booked;

alter table public.availability_slots enable row level security;

-- DB-05: clients never write availability_slots directly (nightly job and DB functions only).
revoke all on public.availability_slots from anon, authenticated;
grant select on public.availability_slots to authenticated;

create policy availability_slots_select_owner on public.availability_slots
  for select to authenticated
  using (public.is_active_user() and tutor_id = (select auth.uid()));
