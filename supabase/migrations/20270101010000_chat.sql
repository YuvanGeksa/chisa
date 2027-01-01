create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Percakapan baru' check (char_length(title) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) between 1 and 4000),
  event_key text unique,
  created_at timestamptz not null default now()
);
create index on public.conversations (user_id, updated_at desc);
create index on public.messages (conversation_id, created_at);
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

revoke all on public.conversations, public.messages from anon, authenticated;
grant select, delete on public.conversations to authenticated;
grant insert (user_id, title), update (title) on public.conversations to authenticated;
grant select on public.messages to authenticated;
grant insert (conversation_id, role, content) on public.messages to authenticated;

create policy conversations_own on public.conversations for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy messages_select_own on public.messages for select to authenticated
  using (exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = (select auth.uid())));
-- Browser hanya boleh menulis pesan 'user'; balasan AI nanti ditulis server.
create policy messages_insert_own on public.messages for insert to authenticated
  with check (role = 'user' and exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = (select auth.uid())));

create trigger conversations_touch before update on public.conversations
  for each row execute function public.touch_updated_at();
create function public.bump_conversation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin update public.conversations set updated_at = now() where id = new.conversation_id; return new; end $$;
revoke execute on function public.bump_conversation() from public, anon, authenticated;
create trigger messages_bump after insert on public.messages
  for each row execute function public.bump_conversation();

-- Perbaikan P0: nama Google tidak boleh jadi nama panggilan (PRD 4.1).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, avatar_url) values (new.id, new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  return new;
end $$;
update public.profiles set preferred_name = null;
