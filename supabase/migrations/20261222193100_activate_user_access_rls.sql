revoke all on table
  public.teams,
  public.review_rules,
  public.review_history,
  public.adrs,
  public.user_roles,
  public.team_memberships,
  public.admin_audit_log
from anon;

grant usage on schema public to authenticated;

grant select, insert, update on table public.teams to authenticated;

grant select, insert, update, delete on table
  public.review_rules,
  public.review_history,
  public.adrs,
  public.team_memberships
to authenticated;

grant select on table
  public.user_roles,
  public.admin_audit_log
to authenticated;

alter table public.teams enable row level security;
alter table public.review_rules enable row level security;
alter table public.review_history enable row level security;
alter table public.adrs enable row level security;
alter table public.user_roles enable row level security;
alter table public.team_memberships enable row level security;
alter table public.admin_audit_log enable row level security;
