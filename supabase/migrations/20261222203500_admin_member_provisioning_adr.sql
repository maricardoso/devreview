insert into public.adrs (
  id,
  team_id,
  title,
  context,
  decision,
  status,
  created_at
)
select
  '44444444-4444-4444-4444-444444444444'::uuid,
  '33333333-3333-3333-3333-333333333333'::uuid,
  'Cadastro administrativo de membros com vinculação posterior',
  'Usuários podem criar contas pela tela inicial, mas não podem escolher times nem receber privilégios antes da validação administrativa.',
  'Somente administradores cadastram vínculos pela interface administrativa. Novas contas nascem como member, sem associações, permanecem pendentes até serem vinculadas a um ou mais times ativos e passam a consultar somente esses times.',
  'accepted',
  '2026-12-22T17:32:59Z'::timestamptz
where not exists (
  select 1
  from public.adrs
  where team_id = '33333333-3333-3333-3333-333333333333'::uuid
    and title = 'Cadastro administrativo de membros com vinculação posterior'
);
