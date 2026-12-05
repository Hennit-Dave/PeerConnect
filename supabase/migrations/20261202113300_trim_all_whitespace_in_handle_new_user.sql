-- PRD §1, §2. Implements L-12, L-14, N-04, N-05, DB-12.
-- Trims all leading/trailing whitespace (not just ASCII spaces) in handle_new_user.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_raw_name text := coalesce(
    nullif(regexp_replace(new.raw_user_meta_data->>'full_name', '^\s+|\s+$', '', 'g'), ''),
    nullif(regexp_replace(new.raw_user_meta_data->>'name', '^\s+|\s+$', '', 'g'), '')
  );
  v_full_name text := nullif(
    regexp_replace(left(v_raw_name, 100), '^\s+|\s+$', '', 'g'),
    ''
  );
begin
  insert into public.profiles (id, full_name)
  values (new.id, v_full_name);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
