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

  if not exists (
    select 1
    from public.team_memberships
    where user_id = target_user_id
  ) then
    raise exception 'Member must be assigned to a team before email confirmation'
      using errcode = '22023';
  end if;

  update auth.users
  set
    email_confirmed_at = coalesce(email_confirmed_at, now()),
    updated_at = now()
  where id = target_user_id;
end;
$function$;

revoke all on function public.confirm_member_email(uuid) from public, anon, authenticated;
grant execute on function public.confirm_member_email(uuid) to authenticated;
