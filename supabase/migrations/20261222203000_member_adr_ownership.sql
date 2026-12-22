alter table public.adrs
  add column created_by uuid references auth.users(id) on delete set null,
  add column created_by_email text;

create or replace function public.capture_adr_creator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if tg_op = 'UPDATE' then
    new.created_by := old.created_by;
    new.created_by_email := old.created_by_email;
  elsif auth.uid() is not null then
    new.created_by := auth.uid();
    select users.email::text
    into new.created_by_email
    from auth.users as users
    where users.id = new.created_by;
  else
    new.created_by := null;
    new.created_by_email := null;
  end if;

  if new.created_by is null then
    select roles.user_id, users.email::text
    into new.created_by, new.created_by_email
    from public.user_roles as roles
    join auth.users as users on users.id = roles.user_id
    where roles.role = 'admin'
    order by users.email
    limit 1;
  elsif new.created_by_email is null then
    select users.email::text
    into new.created_by_email
    from auth.users as users
    where users.id = new.created_by;
  end if;

  return new;
end;
$function$;

create trigger capture_adr_creator_before_write
before insert or update on public.adrs
for each row execute function public.capture_adr_creator();

update public.adrs
set created_by = admin.user_id,
    created_by_email = admin.email
from (
  select roles.user_id, users.email::text as email
  from public.user_roles as roles
  join auth.users as users on users.id = roles.user_id
  where roles.role = 'admin'
  order by users.email
  limit 1
) as admin
where created_by is null;

create index if not exists adrs_created_by_team_id_idx
  on public.adrs (created_by, team_id);

drop policy if exists adrs_admin_manage on public.adrs;

create policy adrs_admin_manage
on public.adrs for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy adrs_member_insert_own
on public.adrs for insert to authenticated
with check (
  created_by = (select auth.uid())
  and (select public.is_team_member(team_id))
);

create policy adrs_member_update_own
on public.adrs for update to authenticated
using (
  created_by = (select auth.uid())
  and (select public.is_team_member(team_id))
)
with check (
  created_by = (select auth.uid())
  and (select public.is_team_member(team_id))
);

create policy adrs_member_delete_own
on public.adrs for delete to authenticated
using (
  created_by = (select auth.uid())
  and (select public.is_team_member(team_id))
);

revoke all on function public.capture_adr_creator() from public, anon, authenticated;
grant execute on function public.capture_adr_creator() to service_role;
