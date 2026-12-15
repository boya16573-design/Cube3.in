-- Cube3 Care update 1. Run ONCE in the Supabase SQL Editor, after schema_medical.sql.
-- Removes payment links and amounts raised. Adds family updates, duplicate-file
-- detection and an audit log of reviewer decisions.

drop policy med_c_create on med_campaigns;
alter table med_campaigns drop constraint if exists med_campaigns_check;
alter table med_campaigns drop column donate_url, drop column checked_payment, drop column raised_amount;

-- A campaign cannot be approved until a reviewer ticks both checks.
alter table med_campaigns add constraint med_approved_needs_checks
  check (status <> 'approved' or (checked_hospital and checked_identity));

create policy med_c_create on med_campaigns for insert to authenticated
  with check (
    owner_id = auth.uid() and status = 'pending' and review_note is null
    and not checked_hospital and not checked_identity
    and (photo_path is null or photo_path like auth.uid()::text || '/%')
  );

-- Progress updates posted by the family (or a reviewer) on an approved campaign.
create table med_updates (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references med_campaigns on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  body text not null check (char_length(body) between 1 and 2000 and med_no_contacts(body)),
  created_at timestamptz not null default now()
);
create index on med_updates (campaign_id, created_at desc);
alter table med_updates enable row level security;
create policy med_u_read on med_updates for select
  using (exists (select 1 from med_campaigns c where c.id = campaign_id));
create policy med_u_create on med_updates for insert to authenticated
  with check (user_id = auth.uid() and exists (
    select 1 from med_campaigns c where c.id = campaign_id and c.status = 'approved'
      and (c.owner_id = auth.uid() or is_med_admin())));
create policy med_u_delete on med_updates for delete to authenticated using (is_med_admin());
grant select on med_updates to anon, authenticated;
grant insert (campaign_id, body) on med_updates to authenticated;  -- time and author are set by the server
grant delete on med_updates to authenticated;

-- Fingerprints of uploaded files, so reviewers can spot the same document or photo
-- reused across campaigns. Computed in the browser, so this catches careless reuse only.
create table med_file_hashes (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references med_campaigns on delete cascade,
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  kind text not null check (kind in ('doc','photo'))
);
create index on med_file_hashes (sha256);
alter table med_file_hashes enable row level security;
create policy med_h_create on med_file_hashes for insert to authenticated
  with check (exists (select 1 from med_campaigns c where c.id = campaign_id and c.owner_id = auth.uid() and c.status = 'pending'));
create policy med_h_read on med_file_hashes for select to authenticated using (is_med_admin());
grant insert on med_file_hashes to authenticated;
grant select on med_file_hashes to authenticated;

-- Who changed a campaign's status or checks, and when. Readable by reviewers only.
create table med_audit (
  id bigint generated always as identity primary key,
  campaign_id uuid not null,
  admin_id uuid,
  old_status text,
  new_status text,
  hospital_checked boolean,
  identity_checked boolean,
  created_at timestamptz not null default now()
);
alter table med_audit enable row level security;
create policy med_a_read on med_audit for select to authenticated using (is_med_admin());
grant select on med_audit to authenticated;

create function med_audit_log() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into med_audit (campaign_id, admin_id, old_status, new_status, hospital_checked, identity_checked)
  values (new.id, auth.uid(), old.status, new.status, new.checked_hospital, new.checked_identity);
  return new;
end $$;
create trigger med_audit_log after update on med_campaigns for each row
  when (old.status is distinct from new.status
     or old.checked_hospital is distinct from new.checked_hospital
     or old.checked_identity is distinct from new.checked_identity)
  execute function med_audit_log();
