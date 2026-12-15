-- Cube3 Care schema. Run once in the Supabase SQL Editor.
-- All names start with med_ so they do not collide with the WakaChat tables.

create table med_admins (
  user_id uuid primary key references auth.users on delete cascade
);
alter table med_admins enable row level security;  -- no policies: only the SQL Editor can edit it

create function is_med_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from med_admins where user_id = auth.uid());
$$;

-- Rejects emails, UPI IDs, links and phone numbers in public text, a common route for scams.
create function med_no_contacts(t text) returns boolean
language sql immutable as $$
  select t !~ '@' and t !~* '(https?://|www\.|wa\.me|t\.me/)' and t !~ '([0-9][ ().-]*){9,}';
$$;

create table med_campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  patient_name text not null check (char_length(patient_name) between 2 and 80),
  title text not null check (char_length(title) between 10 and 120 and med_no_contacts(title)),
  story text not null check (char_length(story) between 100 and 5000 and med_no_contacts(story)),
  category text not null check (category in ('Cancer','Heart','Kidney','Liver','Accident','Child health','Surgery','Other')),
  country text not null check (char_length(country) between 2 and 60),
  hospital text not null check (char_length(hospital) between 2 and 120),
  currency text not null check (currency in ('INR','USD','EUR','GBP','AED','CAD','AUD','SGD','NGN','KES','BDT','PKR')),
  goal_amount numeric(14,2) not null check (goal_amount > 0),
  raised_amount numeric(14,2) not null default 0 check (raised_amount >= 0),
  status text not null default 'pending' check (status in ('pending','approved','rejected','closed')),
  donate_url text check (donate_url ~ '^https://[^\s]+$'),
  review_note text check (char_length(review_note) <= 500),
  photo_path text,
  -- Reviewer checks. A campaign cannot be approved until all are done.
  checked_hospital boolean not null default false,
  checked_identity boolean not null default false,
  checked_payment boolean not null default false,
  check (status <> 'approved' or (checked_hospital and checked_identity and checked_payment and donate_url is not null)),
  consent boolean not null check (consent),
  created_at timestamptz not null default now()
);
create index on med_campaigns (status, created_at desc);
alter table med_campaigns enable row level security;

create policy med_c_read on med_campaigns for select
  using (status in ('approved','closed') or owner_id = auth.uid() or is_med_admin());

-- A new campaign is always pending, with nothing raised and no payment link.
create policy med_c_create on med_campaigns for insert to authenticated
  with check (
    owner_id = auth.uid() and status = 'pending' and raised_amount = 0
    and donate_url is null and review_note is null
    and not checked_hospital and not checked_identity and not checked_payment
    and (photo_path is null or photo_path like auth.uid()::text || '/%')
  );

-- Only admins edit, so a story cannot be changed after it has been checked.
create policy med_c_admin on med_campaigns for update to authenticated
  using (is_med_admin()) with check (is_med_admin());

create policy med_c_delete on med_campaigns for delete to authenticated
  using (is_med_admin() or (owner_id = auth.uid() and status in ('pending','rejected')));

create table med_reports (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references med_campaigns on delete cascade,
  reason text not null check (char_length(reason) between 10 and 1000),
  created_at timestamptz not null default now()
);
alter table med_reports enable row level security;
create policy med_r_create on med_reports for insert with check (true);
create policy med_r_read on med_reports for select to authenticated using (is_med_admin());
create policy med_r_delete on med_reports for delete to authenticated using (is_med_admin());

grant select on med_campaigns to anon, authenticated;
grant insert, update, delete on med_campaigns to authenticated;
grant insert on med_reports to anon, authenticated;
grant select, delete on med_reports to authenticated;

-- Public messages on a campaign. Posting needs an account.
create table med_messages (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references med_campaigns on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40 and med_no_contacts(display_name)),
  body text not null check (char_length(body) between 1 and 500 and med_no_contacts(body)),
  role text not null default 'supporter',
  created_at timestamptz not null default now()
);
create index on med_messages (campaign_id, created_at);
alter table med_messages enable row level security;

-- The server decides the badge and time, so nobody can pose as the family or a reviewer.
create function med_message_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from med_messages where user_id = auth.uid() and created_at > now() - interval '1 minute') >= 5 then
    raise exception 'Too many messages. Please wait a minute.';
  end if;
  new.role := case
    when is_med_admin() then 'reviewer'
    when exists (select 1 from med_campaigns where id = new.campaign_id and owner_id = auth.uid()) then 'family'
    else 'supporter' end;
  new.created_at := now();
  return new;
end $$;
create trigger med_message_stamp before insert on med_messages for each row execute function med_message_stamp();

create policy med_m_read on med_messages for select
  using (exists (select 1 from med_campaigns c where c.id = campaign_id));  -- follows campaign visibility
create policy med_m_create on med_messages for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from med_campaigns c where c.id = campaign_id and c.status = 'approved'));
-- Family members cannot delete other people's messages, so warnings stay visible.
create policy med_m_delete on med_messages for delete to authenticated
  using (user_id = auth.uid() or is_med_admin());

grant select on med_messages to anon, authenticated;
grant insert, delete on med_messages to authenticated;

-- Files. Both buckets are private. Paths look like <user id>/<campaign id>/<file>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('med-docs', 'med-docs', false, 5242880, array['application/pdf','image/jpeg','image/png']),
  ('med-photos', 'med-photos', false, 3145728, array['image/jpeg','image/png','image/webp']);

-- Medical documents: the uploader and admins only.
create policy med_docs_add on storage.objects for insert to authenticated
  with check (bucket_id = 'med-docs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy med_docs_read on storage.objects for select to authenticated
  using (bucket_id = 'med-docs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_med_admin()));
create policy med_docs_del on storage.objects for delete to authenticated
  using (bucket_id = 'med-docs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_med_admin()));

-- Photos: visible to everyone only once the campaign is approved, and locked from then on.
create function med_photo_public(p text) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from med_campaigns where photo_path = p and status in ('approved','closed'));
$$;
create policy med_photo_add on storage.objects for insert to authenticated
  with check (bucket_id = 'med-photos' and (storage.foldername(name))[1] = auth.uid()::text
              and not public.med_photo_public(name));
create policy med_photo_read on storage.objects for select
  using (bucket_id = 'med-photos' and (public.med_photo_public(name)
         or (storage.foldername(name))[1] = auth.uid()::text or public.is_med_admin()));
create policy med_photo_del on storage.objects for delete to authenticated
  using (bucket_id = 'med-photos' and (public.is_med_admin()
         or ((storage.foldername(name))[1] = auth.uid()::text and not public.med_photo_public(name))));

-- After you sign up on the site, make yourself admin (use your own email):
-- insert into med_admins select id from auth.users where email = 'you@example.com';
