alter table public.teams
  add column archived_at timestamptz;

alter table public.review_rules
  add column created_by uuid references auth.users(id) on delete set null,
  add column created_by_email text;

create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.team_memberships (
  user_id uuid not null references auth.users(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  primary key (user_id, team_id)
);

create index team_memberships_team_id_idx
  on public.team_memberships (team_id, user_id);

create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  table_name text not null,
  record_id text,
  team_id uuid references public.teams(id) on delete set null,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$function$;

create or replace function public.is_team_member(target_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.team_memberships as memberships
    join public.teams as teams on teams.id = memberships.team_id
    where memberships.user_id = (select auth.uid())
      and memberships.team_id = target_team_id
      and teams.archived_at is null
  );
$function$;

create or replace function public.list_admin_users()
returns table(user_id uuid, email text, role text)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  return query
    select users.id, users.email::text, roles.role
    from auth.users as users
    join public.user_roles as roles on roles.user_id = users.id
    order by users.email;
end;
$function$;

create or replace function public.create_default_member_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.user_roles (user_id, role)
  values (new.id, 'member')
  on conflict (user_id) do nothing;
  return new;
end;
$function$;

create trigger devreview_create_user_role
after insert on auth.users
for each row execute function public.create_default_member_role();

insert into public.user_roles (user_id, role)
select users.id, 'member'
from auth.users as users
on conflict (user_id) do nothing;

create or replace function public.audit_admin_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  row_data jsonb;
  team_value uuid;
  record_value text;
begin
  if tg_op = 'DELETE' then
    row_data := to_jsonb(old);
  else
    row_data := to_jsonb(new);
  end if;

  if tg_table_name = 'teams' then
    team_value := (row_data ->> 'id')::uuid;
  else
    team_value := (row_data ->> 'team_id')::uuid;
  end if;

  record_value := coalesce(
    row_data ->> 'id',
    concat(row_data ->> 'user_id', ':', row_data ->> 'team_id')
  );

  insert into public.admin_audit_log (
    actor_id, action, table_name, record_id, team_id, old_data, new_data
  )
  values (
    (select auth.uid()),
    tg_op,
    tg_table_schema || '.' || tg_table_name,
    record_value,
    team_value,
    case when tg_op = 'INSERT' then null else to_jsonb(old) end,
    case when tg_op = 'DELETE' then null else to_jsonb(new) end
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$function$;

create or replace function public.capture_review_rule_creator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null then
      new.created_by := null;
      new.created_by_email := null;
    else
      new.created_by := auth.uid();
      select users.email::text
      into new.created_by_email
      from auth.users as users
      where users.id = new.created_by;
    end if;
  else
    new.created_by := old.created_by;
    new.created_by_email := old.created_by_email;
  end if;

  return new;
end;
$function$;

create trigger set_review_rule_creator
before insert or update on public.review_rules
for each row execute function public.capture_review_rule_creator();

create trigger audit_user_roles
after insert or update or delete on public.user_roles
for each row execute function public.audit_admin_change();

create trigger audit_team_memberships
after insert or update or delete on public.team_memberships
for each row execute function public.audit_admin_change();

create trigger audit_teams
after insert or update or delete on public.teams
for each row execute function public.audit_admin_change();

create trigger audit_review_rules
after insert or update or delete on public.review_rules
for each row execute function public.audit_admin_change();

create trigger audit_review_history
after insert or update or delete on public.review_history
for each row execute function public.audit_admin_change();

create trigger audit_adrs
after insert or update or delete on public.adrs
for each row execute function public.audit_admin_change();

create policy user_roles_select_self_or_admin
on public.user_roles for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy team_memberships_select_self_or_admin
on public.team_memberships for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy team_memberships_admin_manage
on public.team_memberships for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy teams_select_for_members
on public.teams for select to authenticated
using (
  archived_at is null
  and (select public.is_team_member(id))
);

create policy teams_select_admin
on public.teams for select to authenticated
using ((select public.is_admin()));

create policy teams_admin_insert
on public.teams for insert to authenticated
with check ((select public.is_admin()));

create policy teams_admin_update
on public.teams for update to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy review_rules_select_for_members
on public.review_rules for select to authenticated
using ((select public.is_team_member(team_id)));

create policy review_rules_admin_manage
on public.review_rules for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy review_history_select_for_members
on public.review_history for select to authenticated
using ((select public.is_team_member(team_id)));

create policy review_history_admin_manage
on public.review_history for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy adrs_select_for_members
on public.adrs for select to authenticated
using ((select public.is_team_member(team_id)));

create policy adrs_admin_manage
on public.adrs for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy admin_audit_log_select_admin
on public.admin_audit_log for select to authenticated
using ((select public.is_admin()));

revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_team_member(uuid) from public, anon;
revoke all on function public.list_admin_users() from public, anon;
revoke all on function public.create_default_member_role() from public, anon, authenticated;
revoke all on function public.audit_admin_change() from public, anon, authenticated;
revoke all on function public.capture_review_rule_creator() from public, anon, authenticated;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_team_member(uuid) to authenticated;
grant execute on function public.list_admin_users() to authenticated;
