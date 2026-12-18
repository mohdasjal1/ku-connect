-- T-02 security migration. Hand-written: Prisma cannot express RLS, CHECK constraints, storage or Realtime.
-- Rules: docs/DATABASE_REQUIREMENTS.md "Row Level Security", ARCHITECTURE §2 and §5, AC17, BR-024.
-- Server code (Prisma via the pooler as role "postgres", Supabase service-role key) bypasses RLS by design.

-- ─── 1. RLS on every table; no write policies for anon/authenticated (AC17) ──
-- With RLS enabled and no policy, the browser roles (anon, authenticated) can neither read nor write.
alter table public.users              enable row level security;
alter table public.voucher_uploads    enable row level security;
alter table public.faculties          enable row level security;
alter table public.departments        enable row level security;
alter table public.programs           enable row level security;
alter table public.batches            enable row level security;
alter table public.posts              enable row level security;
alter table public.replies            enable row level security;
alter table public.votes              enable row level security;
alter table public.conversations      enable row level security;
alter table public.messages           enable row level security;
alter table public.blocks             enable row level security;
alter table public.request_logs       enable row level security;
alter table public.reports            enable row level security;
alter table public.moderation_actions enable row level security;
alter table public.stops              enable row level security;
alter table public.routes             enable row level security;
alter table public.route_stops        enable row level security;
alter table public.walks              enable row level security;
alter table public.areas              enable row level security;
alter table public.saved_homes        enable row level security;
alter table public.guide_pages        enable row level security;
-- Prisma's bookkeeping table is also in "public", which Supabase exposes over its REST API.
alter table public._prisma_migrations enable row level security;

-- ─── 2. The only browser read: messages of the user's own accepted conversations ──
-- (ARCHITECTURE §5; ACCEPTED-only is the documented Recommendation. A pending request's
-- first message is read through the API, never directly.)
create policy "participants read accepted messages"
  on public.messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.conversations c
      where c.id = messages.conversation_id
        and c.status = 'ACCEPTED'
        and (select auth.uid()) in (c.user_a_id, c.user_b_id)
    )
  );

-- ─── 3. Integrity rules Prisma cannot express ───────────────────────────────
alter table public.users
  add constraint users_student_has_batch
  check (role = 'ADMIN' or (batch_id is not null and department_id is not null)); -- Q-17

alter table public.posts
  add constraint posts_scope_matches_scope_id
  check ((scope = 'GENERAL' and scope_id is null) or (scope <> 'GENERAL' and scope_id is not null)),
  add constraint posts_max_three_tags
  check (cardinality(tags) <= 3);

alter table public.votes
  add constraint votes_exactly_one_target
  check (num_nonnulls(post_id, reply_id) = 1);

alter table public.reports
  add constraint reports_exactly_one_target
  check (num_nonnulls(post_id, reply_id) = 1);

alter table public.conversations
  add constraint conversations_ordered_pair
  check (user_a_id < user_b_id),
  add constraint conversations_requester_is_participant
  check (requester_id in (user_a_id, user_b_id));

alter table public.blocks
  add constraint blocks_not_self
  check (blocker_id <> blocked_id);

-- ─── 4. Private voucher bucket (BR-024: JPG, PNG or PDF up to 5 MB) ────────
-- No storage.objects policies: only the server (service-role key) can upload or create signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vouchers', 'vouchers', false, 5242880, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ─── 5. Realtime for messages only ─────────────────────────────────────────
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end
$$;
