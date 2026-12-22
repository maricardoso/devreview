grant usage on schema public to service_role;
grant select on table public.review_history to service_role;

-- Garante leitura de tabelas futuras criadas no schema public pelo MCP server.
alter default privileges in schema public
grant select on tables to service_role;
