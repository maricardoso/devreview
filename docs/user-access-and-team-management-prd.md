# DevReview - PRD de acesso por usuario e administracao de times

**Status:** Requisitos aprovados para planejamento
**Idioma:** Portugues (Brasil)
**Publico:** desenvolvedores, agentes de IA e revisores
**Repositorio:** `maricardoso/devreview`

## 1. Resumo

Este PRD define autenticacao, autorizacao por usuario, associacao de membros a times e administracao dos dados do DevReview. Ele amplia a selecao compartilhada de time descrita em [team-selection-and-data-loading-prd.md](./team-selection-and-data-loading-prd.md).

## 2. Objetivo

Garantir que cada usuario autenticado veja e consulte somente os times aos quais foi associado, enquanto usuarios administradores possam consultar todos os times, gerenciar as associacoes e realizar CRUD completo dos recursos do sistema.

## 3. Papeis e permissoes

### Administrador

- Pode listar, consultar, criar, editar e excluir qualquer time.
- Pode consultar todos os dados de todos os times.
- Pode criar, consultar, editar e excluir regras, historico de reviews e ADRs em qualquer time.
- Pode atribuir e remover membros de qualquer time.
- Nao pode conceder ou remover privilegios de administrador por uma operacao feita diretamente no navegador.

### Membro

- Pode estar associado a um ou mais times.
- Pode listar e selecionar somente os times aos quais foi associado.
- Pode consultar regras, historico e ADRs somente desses times.
- Nao pode criar, editar ou excluir times, associacoes ou dados.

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
- A criacao do primeiro administrador ocorre por procedimento operacional confiavel, a definir antes da implantacao.

### RF-03 - Associacao de membros a times

Um administrador pode associar um membro a um ou mais times e remover essas associacoes.

**Criterios de aceite**

- A associacao e unica por par usuario/time.
- Membros podem consultar somente as proprias associacoes.
- Somente administradores podem criar, editar ou remover associacoes.
- O seletor compartilhado de time lista todos os times para administradores e somente os times associados para membros.

### RF-04 - Consulta de dados por time

As telas Inicio, Regras de Review, Historico e ADRs devem usar o time selecionado, com o banco validando a permissao em toda consulta.

**Criterios de aceite**

- Membros consultam somente registros associados aos seus times.
- Administradores consultam dados de qualquer time.
- Alterar o `team_id` manualmente na requisicao nao permite contornar as politicas.

### RF-05 - CRUD administrativo

Administradores possuem CRUD completo de times, regras, historico de reviews e ADRs.

**Criterios de aceite**

- Cada operacao e autorizada pelo RLS, mesmo quando chamada fora da interface.
- Membros nao conseguem executar operacoes de escrita.
- A exclusao de um time mostra confirmacao e segue a politica de retencao de dados aprovada para registros relacionados.

## 5. Requisitos de dados e autorizacao

- Integrar as contas com `auth.users`.
- Manter o papel global em uma estrutura controlada no banco, com escrita administrativa apenas por caminho confiavel.
- Criar uma tabela de associacoes usuario/time com chaves estrangeiras, restricao unica e indices para consultas por usuario e por time.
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

## 7. Dados de validacao

O arquivo [supabase/seed.sql](../supabase/seed.sql) fornece os times e dados mock necessarios para validar a selecao e o isolamento:

| Time | ID fixo | Regras | Reviews | ADRs |
| --- | --- | ---: | ---: | ---: |
| Frontend | `11111111-1111-1111-1111-111111111111` | 8 | 6 | 5 |
| Backend | `22222222-2222-2222-2222-222222222222` | 3 | 2 | 2 |
| Plataforma | `33333333-3333-3333-3333-333333333333` | 3 | 1 | 1 |

Os registros sao fixtures de desenvolvimento/teste. O seed nao cria usuarios, papeis ou associacoes; esses dados devem ser provisionados em um ambiente de teste por um processo confiavel. Para validar as politicas, associar um membro de teste apenas ao Backend, outro ao Backend e a Plataforma, e conferir que o admin ve os tres times.

O seed deve ser idempotente: usar IDs fixos para os times e ignorar regras, reviews e ADRs que ja existam pelas chaves naturais `(team_id, rule)`, `(team_id, pr_url)` e `(team_id, title)`.

## 8. Validacao de seguranca

Testar no minimo os seguintes cenarios:

1. Usuario anonimo: sem leitura ou escrita nas tabelas protegidas.
2. Membro sem associacoes: sem acesso a times ou registros.
3. Membro associado a um time: leitura permitida somente nesse time.
4. Membro associado a varios times: leitura permitida somente nos times associados.
5. Membro tentando escrita ou alterando `team_id`: operacao negada.
6. Administrador: consulta todos os times, gerencia associacoes e executa CRUD nas entidades previstas.
7. Usuario tentando alterar o proprio papel para `admin`: operacao negada.
8. MCP com `service_role`: ferramentas existentes continuam funcionando conforme seus grants.

## 9. Entrega incremental

1. Definir o procedimento seguro para provisionar o primeiro administrador e a politica de exclusao de times.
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

## 11. Decisoes pendentes antes da implementacao

- Procedimento operacional para criar o primeiro administrador.
- Comportamento de exclusao de time e retencao/arquivamento dos registros relacionados.
- Se a auditoria administrativa deve ser armazenada em tabela propria ou em servico externo.
