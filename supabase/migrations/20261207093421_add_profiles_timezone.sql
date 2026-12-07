-- PRD §7. Implements N-04, N-05, N-20, SEC-12, SEC-16; DB-12, DB-17.
-- One new nullable column, approved by Dave on 2026-12-06 (L-10): an IANA name, so the other
-- participant of a booking can read the session in this person's clock.

alter table public.profiles
  add column timezone text
    constraint profiles_timezone_length_check
      check (timezone is null or char_length(btrim(timezone)) between 1 and 100);

-- DB-10: not in the public select grant, so nobody reads a zone through the table.
-- profiles_update_own already limits the write to the caller's own row.
grant update (timezone) on public.profiles to authenticated;

-- A CHECK cannot look a name up in a view, so a shared helper does it.
create or replace function private.require_timezone(p_timezone text)
returns text
language plpgsql
stable
set search_path = public, pg_temp
as $$
declare
  v_zone text := btrim(p_timezone);
begin
  if v_zone is null
     or char_length(v_zone) not between 1 and 100
     or not exists (
       select 1 from pg_catalog.pg_timezone_names n where n.name = v_zone
     )
  then
    raise exception 'invalid_timezone';
  end if;
  return v_zone;
end;
$$;

revoke execute on function private.require_timezone(text) from public, anon, authenticated;

create or replace function private.enforce_profile_timezone()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.timezone is not null then
    new.timezone := private.require_timezone(new.timezone);
  end if;
  return new;
end;
$$;

revoke execute on function private.enforce_profile_timezone() from public, anon, authenticated;

create trigger profiles_timezone_before_write
  before insert or update of timezone on public.profiles
  for each row execute function private.enforce_profile_timezone();
