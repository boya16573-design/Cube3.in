-- WakaChat core schema. Run in Supabase SQL Editor.
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  created_at timestamptz default now()
);
create table conversations (
  id uuid primary key default gen_random_uuid(),
  is_group boolean default false,
  created_at timestamptz default now()
);
create table conversation_members (
  conversation_id uuid references conversations on delete cascade,
  user_id uuid references profiles on delete cascade,
  primary key (conversation_id, user_id)
);
create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations on delete cascade,
  sender_id uuid not null default auth.uid() references profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz default now()
);
create index on messages (conversation_id, created_at desc);

-- Membership helper (security definer avoids RLS recursion)
create function is_member(cid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from conversation_members
                 where conversation_id = cid and user_id = auth.uid());
$$;

alter table profiles enable row level security;
alter table conversations enable row level security;
alter table conversation_members enable row level security;
alter table messages enable row level security;

create policy "profiles readable by signed-in users" on profiles for select to authenticated using (true);
create policy "own profile insert" on profiles for insert to authenticated with check (id = auth.uid());
create policy "own profile update" on profiles for update to authenticated using (id = auth.uid());

create policy "members read conversations" on conversations for select to authenticated using (is_member(id));
create policy "members read membership" on conversation_members for select to authenticated using (is_member(conversation_id));

create policy "members read messages" on messages for select to authenticated using (is_member(conversation_id));
create policy "members send as self" on messages for insert to authenticated
  with check (sender_id = auth.uid() and is_member(conversation_id));

-- Spam control: max 30 messages per minute per user
create function rate_limit() returns trigger language plpgsql as $$
begin
  if (select count(*) from messages where sender_id = new.sender_id
      and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'Rate limit exceeded';
  end if;
  return new;
end $$;
create trigger messages_rate_limit before insert on messages
  for each row execute function rate_limit();

-- Start (or reuse) a 1:1 chat by username
create function create_dm(other text) returns uuid
language plpgsql security definer set search_path = public as $$
declare oid uuid; cid uuid;
begin
  select id into oid from profiles where username = lower(other);
  if oid is null then raise exception 'User not found'; end if;
  if oid = auth.uid() then raise exception 'Cannot chat with yourself'; end if;
  select c.id into cid from conversations c
    join conversation_members a on a.conversation_id = c.id and a.user_id = auth.uid()
    join conversation_members b on b.conversation_id = c.id and b.user_id = oid
    where not c.is_group limit 1;
  if cid is null then
    insert into conversations default values returning id into cid;
    insert into conversation_members values (cid, auth.uid()), (cid, oid);
  end if;
  return cid;
end $$;

alter publication supabase_realtime add table messages;
