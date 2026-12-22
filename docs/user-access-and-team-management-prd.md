# DevReview - PRD de acesso por usuario e administracao de times

**Status:** Requisitos aprovados para planejamento
**Idioma:** Portugues (Brasil)
**Publico:** desenvolvedores, agentes de IA e revisores
**Repositorio:** `maricardoso/devreview`

## 1. Resumo

Este PRD define autenticacao, autorizacao por usuario, associacao de membros a times e administracao dos dados do DevReview. Ele amplia a selecao compartilhada de time descrita em [team-selection-and-data-loading-prd.md](./team-selection-and-data-loading-prd.md) e e complementado pelo [PRD de time padrao e autoria das regras](./user-default-team-and-rule-ownership-prd.md).

## 2. Objetivo

Garantir que cada usuario autenticado veja e consulte somente os times aos quais foi associado, enquanto usuarios administradores possam consultar todos os times, gerenciar as associacoes e realizar CRUD completo dos recursos do sistema.

## 3. Papeis e permissoes

### Administrador

- Pode listar, consultar, criar e editar qualquer time; pode arquivar e reativar times sem apagar seus dados relacionados.
- Pode consultar todos os dados de todos os times.
- Pode criar, consultar, editar e excluir regras, historico de reviews e ADRs em qualquer time.
- Pode atribuir e remover membros de qualquer time.
- Nao pode conceder ou remover privilegios de administrador por uma operacao feita diretamente no navegador.

### Membro

- Pode estar associado a um ou mais times.
- Pode listar e selecionar somente os times aos quais foi associado.
- Pode consultar regras, historico e ADRs somente desses times.
- Pode criar regras em seus times e editar ou excluir somente regras que criou.
- Nao pode criar, editar ou excluir times, associacoes, historico, ADRs ou regras de outros usuarios.

## 4. Requisitos funcionais

### RF-01 - Autenticacao

O frontend deve permitir que usuarios entrem e saiam usando Supabase Auth. Consultas de dados privados exigem uma sessao valida.

**Criterios de aceite**

- Uma sessao fornece o JWT do usuario ao cliente Supabase.
- Uma requisicao sem sessao nao consegue consultar os dados das tabelas protegidas.
- A publishable key pode permanecer no frontend; a secret key nao pode ser incluida no bundle nem enviada ao navegador.

### RF-02 - Papeis

Cada usuario deve ter um papel global `admin` ou `member`, armazenado em estrutura protegida no banco.

**Criterios de aceite**

- O papel e verificado no banco/RLS, nao confiado a um valor enviado pelo frontend.
- Usuarios nao podem promover a si mesmos a administrador.
- A criacao do primeiro administrador ocorre por procedimento operacional confiavel.

### RF-03 - Associacao de membros a times

Um administrador pode associar um membro a um ou mais times e remover essas associacoes.

**Criterios de aceite**

- A associacao e unica por par usuario/time.
- Membros podem consultar somente as proprias associacoes.
- Somente administradores podem criar, editar ou remover associacoes.
- O seletor compartilhado de time lista todos os times para administradores e somente os times associados para membros.
- Cada usuario pode consultar e alterar seu proprio time padrao na tela de configuracoes.

### RF-04 - Consulta de dados por time

As telas Inicio, Regras de Review, Historico e ADRs devem usar o time selecionado, com o banco validando a permissao em toda consulta.

**Criterios de aceite**

- Membros consultam somente registros associados aos seus times.
- Administradores consultam dados de qualquer time.
- Alterar o `team_id` manualmente na requisicao nao permite contornar as politicas.

### RF-05 - CRUD administrativo

Administradores possuem CRUD completo de regras, historico de reviews e ADRs. Membros podem criar regras nos times associados e atualizar/excluir somente as regras vinculadas ao proprio usuario. A operacao de exclusao de time e implementada como arquivamento para preservar os registros relacionados.

Cada regra deve registrar e identificar seu criador pelo e-mail no momento da criacao. O banco define essa identidade a partir da sessao autenticada; o cliente nao pode escolher nem alterar o criador. O e-mail fica visivel somente para usuarios que ja podem consultar a regra pela politica de acesso ao time.

**Criterios de aceite**

- Cada operacao e autorizada pelo RLS, mesmo quando chamada fora da interface.
- Membros so podem criar regras nos times associados e editar/excluir regras cujo `created_by` seja seu proprio ID.
- A identidade da regra e atribuida pelo banco no momento da criacao e nao pode ser alterada pelo cliente.
- Regras de seed sem autor sao atribuidas a um administrador.
- Membros nao conseguem escrever em times, associacoes, historico, ADRs ou regras de outros usuarios.
- Arquivar ou reativar um time mostra confirmacao e nao apaga seus registros relacionados.
- Regras criadas por um usuario exibem o e-mail registrado na criacao; regras de seed sem autor sao atribuidas a um administrador.

## 5. Requisitos de dados e autorizacao

- Integrar as contas com `auth.users`.
- Manter o papel global em uma estrutura controlada no banco, com escrita administrativa apenas por caminho confiavel.
- Criar novos usuarios com papel `member` por padrao.
- Registrar `created_by` e o e-mail de criacao em cada regra; regras importadas/seed sem autor ficam sob responsabilidade de um administrador.
- Manter a preferencia de time padrao por usuario em tabela propria com RLS para leitura/escrita do proprio registro e validacao de acesso ao time escolhido.
- Criar uma tabela de associacoes usuario/time com chaves estrangeiras, restricao unica e indices para consultas por usuario e por time.
- Adicionar `archived_at` aos times; membros nao podem selecionar times arquivados, administradores podem consulta-los e reativa-los.
- Habilitar RLS em times, associacoes, regras, historico e ADRs.
- Criar politicas para: leitura dos proprios dados de perfil/associacao; leitura de times e registros associados para membros; CRUD global para administradores; nenhuma operacao anonima.
- Revogar o `SELECT` concedido a `anon` na migration `grant_web_anon_read_access` ao ativar o RLS.
- Preservar os grants do `service_role` usados pelo MCP. A secret key continua restrita a processos de servidor.
- Evitar recursao de politicas RLS ao consultar papel e associacoes; usar funcoes auxiliares seguras quando necessario, sem permitir que o cliente altere o proprio papel.

## 6. Requisitos nao funcionais

- A autorizacao deve ser aplicada no banco, nao somente por filtros da interface.
- A interface deve apresentar erros de permissao sem exibir dados de outra selecao.
- Mudancas de associacao devem refletir nas consultas subsequentes do membro.
- Migrations devem ser versionadas e incluir os grants necessarios.
- Logs e auditoria devem permitir identificar quem alterou papeis, associacoes e dados administrativos.
- Registrar alteracoes administrativas em `admin_audit_log`, incluindo ator, operacao, registro e valores anteriores/novos.

## 7. Dados de validacao

O arquivo [supabase/seed.sql](../supabase/seed.sql) fornece os times e dados mock necessarios para validar a selecao e o isolamento. O comando `npm run seed:test-users` cria, de forma idempotente, `admin@admin.com`, um membro por time (Frontend, Backend e Plataforma) e `member-backend-plataforma@devreview.test`, associado a Backend e Plataforma. O provisionamento fica em [supabase/scripts/seed-test-users.mjs](../supabase/scripts/seed-test-users.mjs). Senhas aleatorias de contas novas sao mantidas somente em `.local/test-user-credentials.json`, que e ignorado pelo Git; contas existentes nao tem a senha redefinida.

| Time | ID fixo | Regras | Reviews | ADRs |
| --- | --- | ---: | ---: | ---: |
| Frontend | `11111111-1111-1111-1111-111111111111` | 8 | 6 | 5 |
| Backend | `22222222-2222-2222-2222-222222222222` | 3 | 2 | 2 |
| Plataforma | `33333333-3333-3333-3333-333333333333` | 3 | 1 | 1 |

Os registros sao fixtures de desenvolvimento/teste. A criacao das contas exige `SUPABASE_URL` e `SUPABASE_SECRET_KEY` no `.env`, e as migrations de acesso previamente aplicadas. Para validar as politicas, conferir que cada membro ve apenas seu time e que o admin ve todos os times.

O seed deve ser idempotente: usar IDs fixos para os times e ignorar regras, reviews e ADRs que ja existam pelas chaves naturais `(team_id, rule)`, `(team_id, pr_url)` e `(team_id, title)`.

## 8. Validacao de seguranca

Testar no minimo os seguintes cenarios:

1. Usuario anonimo: sem leitura ou escrita nas tabelas protegidas.
2. Membro sem associacoes: sem acesso a times ou registros.
3. Membro associado a um time: leitura permitida somente nesse time.
4. Membro associado a varios times: leitura permitida somente nos times associados.
5. Membro tentando escrever em regras de outra pessoa ou em times nao associados: operacao negada.
6. Administrador: consulta todos os times, gerencia associacoes e executa CRUD nas entidades previstas.
7. Usuario tentando alterar o proprio papel para `admin`: operacao negada.
8. MCP com `service_role`: ferramentas existentes continuam funcionando conforme seus grants.
9. Criar uma regra autenticado: e-mail do criador exibido e imutavel; somente seu criador e admins podem edita-la ou exclui-la.
10. Regras de seed sem autor ficam atribuídas ao administrador de teste.
11. Preferencia de time padrao e persistida por usuario e nao pode apontar para um time ao qual o membro nao tenha acesso.

## 9. Entrega incremental

1. Provisionar as contas de teste com `npm run seed:test-users`; provisionar administradores de producao por um processo confiavel separado.
2. Implementar autenticacao Supabase no frontend.
3. Criar estruturas de papel e associacao, com migration e dados administrativos provisionados por processo confiavel.
4. Criar politicas RLS e testar isolamento com usuarios e times de teste antes da ativacao.
5. Adicionar interface administrativa para consultar times, executar CRUD e gerenciar associacoes.
6. Atualizar o seletor para respeitar o papel e as associacoes.
7. Habilitar RLS, revogar acesso anonimo e validar as ferramentas MCP.

## 10. Fora de escopo

- Expor a `SUPABASE_SECRET_KEY` no frontend.
- Considerar o seletor de time como mecanismo de autorizacao.
- Permitir que membros gerenciem associacoes ou papeis.
- Conceder escrita a usuarios anonimos.

## 11. Decisoes

- A auditoria administrativa sera mantida na tabela `admin_audit_log`.
- A identidade de criacao das regras sera uma captura do e-mail autenticado no momento da insercao; regras seed sem autor pertencem a um administrador.
