-- Permissões explícitas para todas as tabelas consultadas pelas tools MCP.
grant usage on schema public to service_role;
grant select on table
  public.teams,
  public.review_rules,
  public.review_history,
  public.adrs
to service_role;

-- Mantém novas tabelas públicas acessíveis em modo somente leitura.
alter default privileges in schema public
grant select on tables to service_role;
