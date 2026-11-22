-- Run AFTER schema.sql. Adds Discord-style communities with text channels.
create table communities (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 40),
  owner_id uuid not null references profiles on delete cascade,
  invite_code text unique not null,
  created_at timestamptz default now()
);
create table community_members (
  community_id uuid references communities on delete cascade,
  user_id uuid references profiles on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  primary key (community_id, user_id)
);
-- A channel is a conversation that belongs to a community
alter table conversations add column community_id uuid references communities on delete cascade;
alter table conversations add column name text;

create function is_comm_member(cid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from community_members where community_id = cid and user_id = auth.uid());
$$;

-- Channel messages are readable/writable by every community member
create or replace function is_member(cid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from conversation_members where conversation_id = cid and user_id = auth.uid())
      or exists (select 1 from conversations c join community_members m on m.community_id = c.community_id
                 where c.id = cid and m.user_id = auth.uid());
$$;

alter table communities enable row level security;
alter table community_members enable row level security;
create policy "members read community" on communities for select to authenticated using (is_comm_member(id));
create policy "members read roster" on community_members for select to authenticated using (is_comm_member(community_id));

create function create_community(cname text) returns uuid
language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if char_length(trim(cname)) not between 2 and 40 then raise exception 'Name must be 2-40 characters'; end if;
  insert into communities (name, owner_id, invite_code)
    values (trim(cname), auth.uid(), substr(md5(random()::text || clock_timestamp()::text), 1, 8))
    returning id into new_id;
  insert into community_members values (new_id, auth.uid(), 'owner');
  insert into conversations (community_id, name, is_group) values (new_id, 'general', true);
  return new_id;
end $$;

create function join_community(code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare found uuid;
begin
  select id into found from communities where invite_code = trim(code);
  if found is null then raise exception 'Invalid invite code'; end if;
  insert into community_members values (found, auth.uid(), 'member') on conflict do nothing;
  return found;
end $$;

create function create_channel(cid uuid, cname text) returns uuid
language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if not exists (select 1 from community_members where community_id = cid and user_id = auth.uid() and role = 'owner')
    then raise exception 'Only the owner can create channels'; end if;
  if lower(trim(cname)) !~ '^[a-z0-9-]{2,30}$' then raise exception 'Channel: 2-30 letters, numbers or -'; end if;
  insert into conversations (community_id, name, is_group) values (cid, lower(trim(cname)), true) returning id into new_id;
  return new_id;
end $$;
