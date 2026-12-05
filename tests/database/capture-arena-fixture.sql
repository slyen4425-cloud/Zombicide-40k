-- Test container only. The real migrations provide all Capture tables and RPCs.
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
grant usage on schema auth to authenticated, service_role;
create schema extensions;
create extension pgcrypto with schema extensions;
create schema realtime;
create table realtime.messages(private boolean,extension text);
alter table realtime.messages enable row level security;
create function realtime.topic() returns text language sql stable as $$ select current_setting('realtime.topic',true) $$;
