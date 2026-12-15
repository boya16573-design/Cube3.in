-- Cube3 Care update 2. Run ONCE in the Supabase SQL Editor, after schema_update1.sql.
-- Reports now need a login (sign-up and log-in are protected by CAPTCHA),
-- and one person can send at most 5 reports per hour.

alter table med_reports add column user_id uuid default auth.uid() references auth.users on delete set null;

drop policy med_r_create on med_reports;
revoke insert on med_reports from anon;
create policy med_r_create on med_reports for insert to authenticated
  with check (user_id = auth.uid());

create function med_report_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from med_reports where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many reports. Please try again later.';
  end if;
  return new;
end $$;
create trigger med_report_limit before insert on med_reports for each row execute function med_report_limit();
