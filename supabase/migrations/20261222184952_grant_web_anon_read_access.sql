grant usage on schema public to anon;
grant select on table
  public.teams,
  public.review_rules,
  public.review_history,
  public.adrs
to anon;
