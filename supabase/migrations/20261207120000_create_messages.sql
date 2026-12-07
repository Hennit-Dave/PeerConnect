-- PRD §8, §15. Implements L-10, L-12, N-01, N-05, N-06, N-11, N-12, N-19;
-- DB-01 to DB-07, DB-09, DB-12, DB-17, DB-18.

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint messages_content_trimmed_length
    check (char_length(regexp_replace(content, '^\s+|\s+$', '', 'g')) between 1 and 1000)
);

create index messages_booking_created_idx
  on public.messages (booking_id, created_at);

alter table public.messages enable row level security;

revoke all on public.messages from anon, authenticated;
grant select, insert (booking_id, content), update (read_at)
  on public.messages to authenticated;

create policy messages_select_participant on public.messages
  for select to authenticated
  using (
    private.is_active_user()
    and exists (
      select 1
      from public.bookings b
      where b.id = messages.booking_id
        and (select auth.uid()) in (b.requester_id, b.tutor_id)
    )
  );

create policy messages_insert_participant on public.messages
  for insert to authenticated
  with check (
    private.is_active_user()
    and private.is_eligible_user()
    and sender_id = (select auth.uid())
    and exists (
      select 1
      from public.bookings b
      where b.id = messages.booking_id
        and (select auth.uid()) in (b.requester_id, b.tutor_id)
        and b.status = 'confirmed'
        and not private.has_block_between(b.requester_id, b.tutor_id)
    )
  );

create policy messages_update_read on public.messages
  for update to authenticated
  using (
    private.is_active_user()
    and private.is_eligible_user()
    and sender_id <> (select auth.uid())
    and exists (
      select 1
      from public.bookings b
      where b.id = messages.booking_id
        and (select auth.uid()) in (b.requester_id, b.tutor_id)
        and not private.has_block_between(b.requester_id, b.tutor_id)
    )
  )
  with check (
    private.is_active_user()
    and private.is_eligible_user()
    and sender_id <> (select auth.uid())
    and read_at is not null
    and exists (
      select 1
      from public.bookings b
      where b.id = messages.booking_id
        and (select auth.uid()) in (b.requester_id, b.tutor_id)
        and not private.has_block_between(b.requester_id, b.tutor_id)
    )
  );

-- Trims leading/trailing whitespace, rejects inserts on closed bookings, and enforces
-- the 20 messages per trailing 60 seconds limit per booking under concurrency (N-12).
create or replace function private.messages_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_caller uuid := (select auth.uid());
  v_requester uuid;
  v_tutor uuid;
  v_status public.booking_status;
  v_recent_count integer;
begin
  if new.content is null then
    return new;
  end if;

  new.content := regexp_replace(new.content, '^\s+|\s+$', '', 'g');

  -- Let the table constraint reject empty or oversized content before locking or counting.
  if char_length(new.content) < 1 or char_length(new.content) > 1000 then
    return new;
  end if;

  -- Unauthorized, suspended, uneligible, or blocked callers fall through to RLS (42501).
  if not private.is_active_user()
     or not private.is_eligible_user()
     or new.sender_id is distinct from v_caller then
    return new;
  end if;

  select b.requester_id, b.tutor_id, b.status
    into v_requester, v_tutor, v_status
  from public.bookings b
  where b.id = new.booking_id;

  if v_requester is null
     or v_caller not in (v_requester, v_tutor)
     or private.has_block_between(v_requester, v_tutor) then
    return new;
  end if;

  if v_status <> 'confirmed' then
    raise exception 'chat_closed';
  end if;

  perform pg_advisory_xact_lock(hashtext('messages_rate:' || new.booking_id::text));

  select count(*)
    into v_recent_count
  from public.messages m
  where m.booking_id = new.booking_id
    and m.created_at > now() - interval '60 seconds';

  if v_recent_count >= 20 then
    raise exception 'rate_limited';
  end if;

  return new;
end;
$$;

revoke execute on function private.messages_before_insert() from public, anon, authenticated;

create trigger messages_before_insert
  before insert on public.messages
  for each row
  execute function private.messages_before_insert();

-- Locks read_at to a single server-stamped transition from NULL to now().
create or replace function private.messages_before_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_caller uuid := (select auth.uid());
begin
  if not private.is_active_user()
     or not private.is_eligible_user()
     or v_caller is null
     or old.sender_id = v_caller
     or not exists (
       select 1
       from public.bookings b
       where b.id = old.booking_id
         and v_caller in (b.requester_id, b.tutor_id)
         and not private.has_block_between(b.requester_id, b.tutor_id)
     ) then
    return new;
  end if;

  if old.read_at is not null or new.read_at is null then
    raise exception 'not_allowed';
  end if;

  new.read_at := now();
  return new;
end;
$$;

revoke execute on function private.messages_before_update() from public, anon, authenticated;

create trigger messages_before_update
  before update on public.messages
  for each row
  execute function private.messages_before_update();

-- Sends one unread 'new_message' notice per booking for the other participant (PRD §15, DB-17).
create or replace function private.notify_new_message()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_requester uuid;
  v_tutor uuid;
  v_recipient uuid;
begin
  select b.requester_id, b.tutor_id
    into v_requester, v_tutor
  from public.bookings b
  where b.id = new.booking_id;

  if v_requester is null then
    return null;
  end if;

  v_recipient := case when new.sender_id = v_requester then v_tutor else v_requester end;

  perform pg_advisory_xact_lock(
    hashtext('new_message_notice:' || new.booking_id::text || ':' || v_recipient::text)
  );

  if not exists (
    select 1
    from public.notifications n
    where n.user_id = v_recipient
      and n.type = 'new_message'
      and n.read_at is null
      and n.payload ->> 'booking_id' = new.booking_id::text
  ) then
    insert into public.notifications (user_id, type, payload)
    values (
      v_recipient,
      'new_message',
      jsonb_build_object('booking_id', new.booking_id)
    );
  end if;

  return null;
end;
$$;

revoke execute on function private.notify_new_message() from public, anon, authenticated;

create trigger messages_after_insert_notify
  after insert on public.messages
  for each row
  execute function private.notify_new_message();

alter publication supabase_realtime add table public.messages;
