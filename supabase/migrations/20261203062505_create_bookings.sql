-- PRD §6, §7. Implements R-01, L-11, L-13, N-01, N-05, N-11; DB-01 to DB-07, DB-16 to DB-18.

create type public.booking_status as enum ('confirmed', 'completed', 'cancelled', 'no_show');

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.requests (id) on delete cascade,
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  scheduled_start_utc timestamptz,
  scheduled_end_utc timestamptz,
  status public.booking_status not null default 'confirmed',
  reschedule_count integer not null default 0 check (reschedule_count between 0 and 2),
  daily_room_url text,
  created_at timestamptz not null default now(),
  check (requester_id <> tutor_id),
  check (
    (scheduled_start_utc is null and scheduled_end_utc is null)
    or (
      scheduled_start_utc is not null
      and scheduled_end_utc is not null
      and scheduled_end_utc > scheduled_start_utc
    )
  )
);

create index bookings_tutor_id_idx on public.bookings (tutor_id);
create index bookings_requester_id_idx on public.bookings (requester_id);

alter table public.bookings enable row level security;

-- DB-05: clients never insert, update, or delete bookings directly (DB functions only).
revoke all on public.bookings from anon, authenticated;
grant select on public.bookings to authenticated;

create policy bookings_select_participant on public.bookings
  for select to authenticated
  using (public.is_active_user() and (select auth.uid()) in (requester_id, tutor_id));

-- A booking's tutor can read the claimed request behind their booking.
create policy requests_select_booking_tutor on public.requests
  for select to authenticated
  using (
    public.is_active_user()
    and exists (
      select 1 from public.bookings b
      where b.request_id = requests.id and b.tutor_id = (select auth.uid())
    )
  );

-- DB-07: a requester on a confirmed booking can read unbooked slots of that booking's tutor.
create policy availability_slots_select_booking_requester on public.availability_slots
  for select to authenticated
  using (
    public.is_active_user()
    and not is_booked
    and exists (
      select 1 from public.bookings b
      where b.tutor_id = availability_slots.tutor_id
        and b.requester_id = (select auth.uid())
        and b.status = 'confirmed'
    )
  );
