-- T-02 fix: let participants read their accepted conversations' messages (Realtime, ARCHITECTURE §5)
-- and remove leftover table privileges from the browser roles.
--
-- Found by tests/db/rls.test.ts: this Supabase project grants anon/authenticated no SELECT/INSERT/UPDATE/DELETE
-- on tables created by "postgres", so the messages policy alone was not enough (42501 permission denied).
-- Its subquery on conversations was also blocked by conversations' RLS (no policies), so the membership
-- check moves into a SECURITY DEFINER function owned by "postgres" (the table owner, which bypasses RLS).

-- 1. Membership check outside the exposed "public" schema (PostgREST does not serve "private").
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.is_accepted_participant(conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversations c
    where c.id = conversation
      and c.status = 'ACCEPTED'
      and (select auth.uid()) in (c.user_a_id, c.user_b_id)
  );
$$;

revoke all on function private.is_accepted_participant(uuid) from public, anon;
grant execute on function private.is_accepted_participant(uuid) to authenticated;

-- 2. Replace the policy to use the function; grant the one browser privilege the app needs.
drop policy if exists "participants read accepted messages" on public.messages;
create policy "participants read accepted messages"
  on public.messages
  for select
  to authenticated
  using (private.is_accepted_participant(conversation_id));

grant select on table public.messages to authenticated;

-- 3. Hardening: RLS does not cover TRUNCATE, so browser roles get no leftover table privileges at all,
--    now or for tables created later by "postgres" (migrations).
revoke truncate, references, trigger, maintain on all tables in schema public from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger, maintain on tables from anon, authenticated;
