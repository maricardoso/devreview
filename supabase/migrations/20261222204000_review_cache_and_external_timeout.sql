create table public.review_cache (
  cache_key text primary key,
  team_id uuid not null references public.teams(id) on delete cascade,
  cache_type text not null,
  result jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index review_cache_team_id_expires_at_idx
  on public.review_cache (team_id, expires_at);

revoke all on table public.review_cache from anon, authenticated;
grant select, insert, update, delete on table public.review_cache to service_role;
grant usage on schema public to service_role;

update public.adrs
set status = 'accepted',
    decision = 'Usar chave hashada por time e entrada de consulta no Supabase com TTL de 24h. Consultas vencidas são ignoradas e novas consultas atualizam o cache.'
where title = 'Estratégia de cache para resultados de review';

update public.adrs
set status = 'accepted',
    decision = 'Aplicar timeout de 10 segundos às consultas externas do servidor MCP e retornar uma falha explícita quando o limite expirar.'
where title = 'Timeout para integrações externas';
