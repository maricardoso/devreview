grant usage on schema public to service_role;

grant all on table
  public.user_roles,
  public.team_memberships,
  public.admin_audit_log
to service_role;

grant execute on function public.is_admin() to service_role;
grant execute on function public.is_team_member(uuid) to service_role;
grant execute on function public.list_admin_users() to service_role;
grant execute on function public.audit_admin_change() to service_role;
grant execute on function public.capture_review_rule_creator() to service_role;
