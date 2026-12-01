-- R-04 password audit (SEC-16, L-10, U-03). Supabase Auth owns the password hash in
-- auth.users.encrypted_password. PeerConnect's own schema must never hold one, so no table
-- or view in `public` may have a column that looks like a password.
begin;
select plan(2);

select isnt_empty(
  $$select 1 from information_schema.tables where table_schema = 'public'$$,
  'the public schema has tables to inspect (the check below is not vacuous)'
);

select is_empty(
  $$select table_name, column_name
      from information_schema.columns
     where table_schema = 'public'
       and column_name ~* '(passw|passwd|pwd)'$$,
  'no table or view in public has a password-like column'
);

select * from finish();
rollback;
