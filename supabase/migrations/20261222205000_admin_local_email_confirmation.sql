drop function if exists public.list_admin_users();

create or replace function public.list_admin_users()
returns table(user_id uuid, email text, role text, email_confirmed boolean)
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
    select
      users.id,
      users.email::text,
      roles.role,
      coalesce(users.email_confirmed_at is not null, false)
    from auth.users as users
    join public.user_roles as roles on roles.user_id = users.id
    order by users.email;
end;
$function$;

create or replace function public.confirm_member_email(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.user_roles
    where user_id = target_user_id
      and role = 'member'
  ) then
    raise exception 'Only member accounts can be confirmed from this local flow'
      using errcode = '22023';
  end if;

  update auth.users
  set
    email_confirmed_at = coalesce(email_confirmed_at, now()),
    confirmed_at = coalesce(confirmed_at, now()),
    updated_at = now()
  where id = target_user_id;
end;
$function$;

revoke all on function public.list_admin_users() from public, anon, authenticated;
revoke all on function public.confirm_member_email(uuid) from public, anon, authenticated;
grant execute on function public.list_admin_users() to authenticated;
grant execute on function public.confirm_member_email(uuid) to authenticated;
