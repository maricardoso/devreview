create table public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  default_team_id uuid references public.teams(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

create policy user_preferences_select_self
on public.user_preferences for select to authenticated
using (user_id = (select auth.uid()));

create policy user_preferences_insert_self
on public.user_preferences for insert to authenticated
with check (
  user_id = (select auth.uid())
  and (
    default_team_id is null
    or (select public.is_admin())
    or (select public.is_team_member(default_team_id))
  )
);

create policy user_preferences_update_self
on public.user_preferences for update to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and (
    default_team_id is null
    or (select public.is_admin())
    or (select public.is_team_member(default_team_id))
  )
);

grant select, insert, update on table public.user_preferences to authenticated;
grant all on table public.user_preferences to service_role;
