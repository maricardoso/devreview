-- Seed data do DevReview
-- Team ID fixo para facilitar referência no MCP server e nos roteiros do curso

-- Promove a conta administrativa de teste antes da criacao das regras.
insert into public.user_roles (user_id, role)
select users.id, 'admin'
from auth.users as users
where lower(users.email) = 'admin@admin.com'
on conflict (user_id) do update
set role = excluded.role, updated_at = now();

-- Time
insert into teams (id, name) values
  ('11111111-1111-1111-1111-111111111111', 'Frontend'),
  ('22222222-2222-2222-2222-222222222222', 'Backend'),
  ('33333333-3333-3333-3333-333333333333', 'Plataforma')
on conflict (id) do nothing;

-- Regras de code review
insert into review_rules (team_id, category, severity, active, rule)
select seed_row.team_id, seed_row.category, seed_row.severity, seed_row.active, seed_row.rule
from (values
  ('11111111-1111-1111-1111-111111111111'::uuid, 'security',     'error',   true,  'Nunca expor chaves de API ou tokens em código-fonte'),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'architecture', 'error',   true,  'Separar lógica de negócio da camada de apresentação'),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'performance',  'warning', true,  'Evitar renderizações desnecessárias em componentes React'),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'style',        'warning', true,  'Usar nomenclatura camelCase para variáveis e funções'),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'architecture', 'warning', false, 'Evitar dependências circulares entre módulos'),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'style',        'info',    true,  'Documentar funções públicas com JSDoc'),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'performance',  'info',    true,  'Utilizar lazy loading para rotas secundárias'),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'security',     'warning', true,  'Validar e sanitizar todos os inputs do usuário'),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'architecture', 'error',   true,  'Manter regras de domínio fora dos handlers HTTP'),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'security',     'error',   true,  'Validar autorização em todas as rotas privadas'),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'performance',  'warning', true,  'Paginar consultas que retornam coleções extensas'),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'security',     'error',   true,  'Rotacionar credenciais de serviço em intervalos definidos'),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'performance',  'warning', true,  'Monitorar o orçamento de latência dos serviços críticos'),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'style',        'info',    false, 'Documentar os contratos públicos das APIs internas')
) as seed_row(team_id, category, severity, active, rule)
where not exists (
  select 1
  from review_rules existing
  where existing.team_id = seed_row.team_id
    and existing.rule = seed_row.rule
);

-- Histórico de reviews
insert into review_history (team_id, pr_url, pr_number, repo, issues_found, reviewed_at, review_summary)
select seed_row.team_id, seed_row.pr_url, seed_row.pr_number, seed_row.repo,
  seed_row.issues_found, seed_row.reviewed_at, seed_row.review_summary
from (values
  ('11111111-1111-1111-1111-111111111111'::uuid, 'https://github.com/alura/devreview/pull/142', 142, 'alura/devreview', 5, '2026-03-15T14:32:00Z'::timestamptz, 'Exposição de variável de ambiente no bundle de produção detectada.'),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'https://github.com/alura/devreview/pull/139', 139, 'alura/devreview', 2, '2026-03-14T10:10:00Z'::timestamptz, 'Lógica de negócio misturada com componente de UI.'),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'https://github.com/alura/platform/pull/137', 137, 'alura/platform', 0, '2026-03-13T09:00:00Z'::timestamptz, 'Nenhum problema encontrado. PR aprovado sem ressalvas.'),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'https://github.com/alura/platform/pull/201', 201, 'alura/platform', 8, '2026-03-12T16:45:00Z'::timestamptz, 'Múltiplas violações de arquitetura e padrões de nomenclatura.'),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'https://github.com/alura/mobile-app/pull/88', 88, 'alura/mobile-app', 1, '2026-03-11T11:20:00Z'::timestamptz, 'Input sem validação adequada no formulário de cadastro.'),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'https://github.com/alura/mobile-app/pull/55', 55, 'alura/mobile-app', 3, '2026-03-10T08:05:00Z'::timestamptz, 'Componentes sem uso de memo causando re-renders em lista.'),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'https://github.com/demo-company/backend-api/pull/42', 42, 'demo-company/backend-api', 3, '2026-03-18T14:20:00Z'::timestamptz, 'A revisão encontrou falhas de autorização e uma consulta sem paginação.'),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'https://github.com/demo-company/backend-api/pull/39', 39, 'demo-company/backend-api', 0, '2026-03-16T09:10:00Z'::timestamptz, 'Nenhum problema encontrado nos endpoints revisados.'),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'https://github.com/demo-company/platform-infra/pull/17', 17, 'demo-company/platform-infra', 2, '2026-03-19T11:45:00Z'::timestamptz, 'Configuração de alertas incompleta e segredo de teste no arquivo de exemplo.')
) as seed_row(team_id, pr_url, pr_number, repo, issues_found, reviewed_at, review_summary)
where not exists (
  select 1
  from review_history existing
  where existing.team_id = seed_row.team_id
    and existing.pr_url = seed_row.pr_url
);

-- ADRs (Architecture Decision Records)
insert into adrs (team_id, title, context, decision, status, created_at)
select seed_row.team_id, seed_row.title, seed_row.context, seed_row.decision,
  seed_row.status, seed_row.created_at
from (values
  ('11111111-1111-1111-1111-111111111111'::uuid, 'Adoção de Redux Toolkit para gerenciamento de estado', 'O projeto cresceu e o estado local ficou difícil de manter entre múltiplas páginas. Avaliamos Context API, Zustand e Redux Toolkit.', 'Usar Redux Toolkit como solução padrão de estado global, com slices organizados por domínio de negócio.', 'accepted', '2026-01-10T00:00:00Z'::timestamptz),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'Uso de TailwindCSS como framework de estilo', 'Avaliamos Styled Components, CSS Modules e Tailwind. Velocidade de desenvolvimento, consistência e tamanho do bundle foram os critérios principais.', 'Adotar TailwindCSS com tema escuro customizado baseado em gray-950, complementado por shadcn/ui para componentes de interface.', 'accepted', '2026-01-18T00:00:00Z'::timestamptz),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'Estratégia de cache para resultados de review', 'Reviews repetidos do mesmo PR geram custo desnecessário de tokens de LLM e aumentam o tempo de espera do usuário.', 'Usar chave hashada por time e entrada de consulta no Supabase. O TTL é configurável pela variável ADR_CACHE_TTL_HOURS, com 24 horas como padrão.', 'accepted', '2026-02-05T00:00:00Z'::timestamptz),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'Autenticação via JWT customizado', 'Implementação inicial usava JWT próprio antes da integração com Supabase Auth. Gerava overhead de manutenção.', 'Substituído por Supabase Auth. Esta ADR está obsoleta e mantida apenas como registro histórico.', 'deprecated', '2025-11-20T00:00:00Z'::timestamptz),
  ('11111111-1111-1111-1111-111111111111'::uuid, 'Monorepo com npm workspaces', 'Backend (MCP server) e frontend precisam compartilhar tipos TypeScript e evitar desincronização de interfaces.', 'Usar npm workspaces com packages separados: apps/web para frontend e apps/mcp-server para o servidor MCP customizado.', 'accepted', '2026-02-22T00:00:00Z'::timestamptz),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'Armazenamento transacional do backend', 'Os serviços precisam persistir operações concorrentes sem perder consistência entre entidades relacionadas.', 'Usar transações PostgreSQL para operações que atualizam múltiplas tabelas.', 'accepted', '2026-02-12T00:00:00Z'::timestamptz),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'Timeout para integrações externas', 'Chamadas a serviços externos podem ficar pendentes e consumir conexões do pool por tempo excessivo.', 'Aplicar timeout às consultas externas do servidor MCP. O limite é configurável pela variável MCP_OPERATION_TIMEOUT_MS, com 10000 ms como padrão, e o limite expirado gera uma falha explícita.', 'accepted', '2026-03-01T00:00:00Z'::timestamptz),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'Observabilidade centralizada', 'A equipe precisa correlacionar falhas entre serviços distribuídos e acompanhar latência em um único lugar.', 'Padronizar logs estruturados, métricas e traces distribuídos para os serviços da plataforma.', 'accepted', '2026-02-28T00:00:00Z'::timestamptz),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'Cadastro administrativo de membros com vinculação posterior', 'Usuários podem criar contas pela tela inicial, mas não podem escolher times nem receber privilégios antes da validação administrativa.', 'Somente administradores cadastram vínculos pela interface administrativa. Novas contas nascem como member, sem associações, permanecem pendentes até serem vinculadas a um ou mais times ativos e passam a consultar somente esses times.', 'accepted', '2026-12-22T17:32:59Z'::timestamptz)
) as seed_row(team_id, title, context, decision, status, created_at)
where not exists (
  select 1
  from adrs existing
  where existing.team_id = seed_row.team_id
    and existing.title = seed_row.title
);

-- Regras antigas ou inseridas antes do provisionamento recebem autoria administrativa.
update public.review_rules
set created_by = admin.user_id,
    created_by_email = admin.email
from (
  select roles.user_id, users.email::text as email
  from public.user_roles as roles
  join auth.users as users on users.id = roles.user_id
  where roles.role = 'admin'
  order by users.email
  limit 1
) as admin
where created_by is null;

-- ADRs antigas ou inseridas antes do provisionamento recebem autoria administrativa.
update public.adrs
set created_by = admin.user_id,
    created_by_email = admin.email
from (
  select roles.user_id, users.email::text as email
  from public.user_roles as roles
  join auth.users as users on users.id = roles.user_id
  where roles.role = 'admin'
  order by users.email
  limit 1
) as admin
where created_by is null;
