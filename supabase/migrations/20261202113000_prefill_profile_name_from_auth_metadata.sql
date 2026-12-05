-- PRD §1, §2. Implements L-12, L-14, N-04, N-05, DB-12.
-- Pre-fills profiles.full_name from OAuth metadata on new auth.users inserts (no backfill).

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_raw_name text := coalesce(
    nullif(btrim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data->>'name'), '')
  );
  v_full_name text := nullif(btrim(left(v_raw_name, 100)), '');
begin
  insert into public.profiles (id, full_name)
  values (new.id, v_full_name);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
