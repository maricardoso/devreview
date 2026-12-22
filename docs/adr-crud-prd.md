# PRD: CRUD de ADRs por time e autoria

**Status:** Requisitos aprovados para implementacao

**Idioma:** Portugues (Brasil)

**Publico:** desenvolvedores, agentes de IA e revisores

**Repositorio:** `maricardoso/devreview`

## 1. Resumo

Este PRD define a implementacao completa do CRUD de ADRs (Architecture Decision Records), seguindo o mesmo modelo de autoria e autorizacao ja adotado pelas regras de review: administradores gerenciam ADRs de todos os times e membros podem criar ADRs nos seus times e alterar ou excluir somente as ADRs que criaram.

O documento complementa os PRDs de [acesso por usuario e administracao de times](./user-access-and-team-management-prd.md) e de [time padrao e autoria das regras](./user-default-team-and-rule-ownership-prd.md).

## 2. Objetivo

Permitir que ADRs sejam criadas, consultadas, editadas e excluidas pelo frontend e pelas ferramentas MCP autorizadas, respeitando o time selecionado, o papel do usuario e a autoria de cada registro.

## 3. Requisitos funcionais

### RF-01 - Consulta de ADRs

- A lista de ADRs continua limitada ao time selecionado.
- Administradores podem consultar ADRs de qualquer time.
- Membros podem consultar ADRs somente nos times aos quais estejam associados.
- O filtro por status deve continuar oferecendo Todas, Propostas, Aceitas e Depreciadas.
- Cada ADR deve apresentar titulo, status, contexto, decisao, data e informacao do autor.

### RF-02 - Criacao

- Administradores podem criar ADRs em qualquer time.
- Membros podem criar ADRs somente em times associados.
- A criacao exige titulo, contexto e decisao.
- O status inicial deve ser `proposed`, `accepted` ou `deprecated`, com `proposed` como valor padrao.
- `team_id`, `created_by` e `created_by_email` devem ser definidos pelo cliente ou pelo banco conforme descrito na secao de dados e autorizacao.
- O cliente nao pode atribuir uma ADR a um autor diferente da sessao autenticada.

### RF-03 - Edicao

- Administradores podem editar ADRs de qualquer time.
- Membros podem editar somente ADRs cujo `created_by` seja o proprio ID.
- Membros nao podem alterar o time ou atribuir autoria de uma ADR de outra pessoa.
- O autor nao pode ser alterado durante a atualizacao.
- Os campos editaveis sao titulo, contexto, decisao e status.

### RF-04 - Exclusao

- Administradores podem excluir ADRs de qualquer time.
- Membros podem excluir somente ADRs que criaram e somente enquanto estiverem associados ao time.
- A interface deve solicitar confirmacao antes da exclusao permanente.
- A exclusao deve ser feita pelo banco com RLS como autorizacao final.

### RF-05 - Interface

- Exibir o botao “Nova ADR” para administradores e membros autorizados em um time selecionado.
- Exibir botoes de editar e excluir somente nas ADRs gerenciaveis pelo usuario.
- O modal deve funcionar nos modos criacao e edicao, com estados de carregamento e erros.
- Ao salvar ou excluir, atualizar a lista com base no time selecionado.
- Para registros preexistentes sem autoria, exibir uma indicacao neutra como “Dados preexistentes”.
- Ocultar controles que o usuario nao possa usar nao substitui a verificacao no banco.

### RF-06 - MCP

- Atualizar ou adicionar ferramentas MCP para consulta, criacao, atualizacao e exclusao de ADRs quando o escopo da entrega incluir operacoes de escrita.
- O servidor MCP deve usar `service_role` e o formato de entrada e retorno deve seguir as ferramentas MCP existentes.
- Ferramentas MCP de escrita devem validar `team_id`, campos obrigatorios, status e existencia da ADR.
- Atualizacoes e exclusoes devem impedir alteracao da autoria e preservar o modelo de autorizacao definido no banco.
- Atualizar [docs/mcp-tools.md](./mcp-tools.md) e o resumo de tools no [README.md](../README.md) quando o conjunto de tools mudar.

## 4. Dados e autorizacao

### Campos de autoria

Adicionar a tabela `adrs`:

- `created_by uuid references auth.users(id)`
- `created_by_email text`

O banco deve atribuir na insercao:

- `created_by = auth.uid()`;
- `created_by_email` a partir de `auth.users.email`;
- em registros autenticados sem e-mail resolvido, reutilizar o e-mail encontrado pelo mesmo usuario.

Uma ADR criada por seed ou por processo sem usuario autenticado deve ser atribuida a um administrador existente. ADRs antigas sem autor tambem devem ser atribuidas a um administrador em migration, nunca a um membro.

Triggers devem impedir alteracao de `created_by` e `created_by_email` em `UPDATE`.

### RLS

- Selecao:
  - membro associado ao `team_id`;
  - administrador em qualquer time.
- Insercao:
  - administrador em qualquer time;
  - membro associado ao time e com `created_by = auth.uid()`.
- Atualizacao:
  - administrador em qualquer time;
  - criador autenticado da ADR, enquanto continuar associado ao time.
- Exclusao:
  - administrador em qualquer time;
  - criador autenticado da ADR, enquanto continuar associado ao time.

As politicas devem considerar o time atual da ADR e verificar o papel e as associacoes diretamente no banco.

### Grants

- Conceder ao role `authenticated` somente os privilegios necessarios para as operacoes permitidas.
- Preservar os grants de leitura e escrita usados pelo MCP com `service_role`.
- Nao conceder acesso a usuarios `anon`.
- A migration deve incluir indices em `(created_by, team_id)` e os grants exigidos pelas ferramentas MCP.

## 5. Criterios de aceite

1. Ao entrar como membro associado ao Frontend, o usuario pode consultar as ADRs desse time.
2. O membro nao pode consultar ADRs de um time ao qual nao esteja associado.
3. O membro pode criar uma ADR em um time associado e a interface exibe seu e-mail como autor.
4. O membro consegue editar e excluir somente ADRs criadas por ele.
5. Outro membro do mesmo time nao consegue editar nem excluir a ADR criada pelo primeiro membro.
6. Membros nao conseguem criar ADRs em times aos quais nao estejam associados.
7. Administradores conseguem criar, consultar, editar e excluir ADRs de qualquer time.
8. Uma tentativa de alterar `created_by` ou `created_by_email` em uma atualizacao nao tem efeito.
9. ADRs antigas e fixtures sem autor exibem “Dados preexistentes” ou pertencem a um administrador, nunca a um membro.
10. Um usuario removido de um time perde consulta e gestao das ADRs desse time.
11. Atualizar status, titulo, contexto ou decisao persiste e atualiza a lista sem recarregar a pagina manualmente.
12. Excluir uma ADR exige confirmacao e remove o registro apos sucesso no banco.
13. Chamadas diretas ao Supabase fora da interface respeitam as politicas RLS.

## 6. Validacao

Usar as contas e times de teste descritos no seed:

- Admin: CRUD completo em todos os times.
- Membro do Frontend: cria e gerencia somente ADRs proprias no Frontend.
- Membro do Backend: cria e gerencia somente ADRs proprias no Backend.
- Membro da Plataforma: cria e gerencia somente ADRs proprias na Plataforma.
- `member-backend-plataforma@devreview.test`: valida isolamento e CRUD nos times Backend e Plataforma.

Validar tambem:

- Criacao com cada status.
- Edicao por autor e por administrador.
- Tentativa de edicao por outro membro.
- Tentativa de alteracao de autoria.
- Exclusao por autor, administrador e usuario nao autorizado.
- Revogacao de associacao e reincorporacao ao time.
- Consultas MCP existentes e futuras permanecem funcionando.

## 7. Entrega incremental

1. Criar migration para campos de autoria, indices, trigger e policies RLS de ADR.
2. Atualizar os ADR fixtures e atribuir registros antigos a um administrador.
3. Atualizar o tipo `Adr` no frontend e o estado Redux quando necessario.
4. Implementar autoria e permissoes de botoes em `AdrsPage`.
5. Adaptar a criacao e atualizacao para enviar somente campos permitidos.
6. Implementar ou atualizar exclusao com confirmacao e tratamento de erros.
7. Atualizar/adicionar ferramentas MCP de ADR, respeitando os requisitos de autorizacao e documentacao.
8. Executar build do frontend e do servidor MCP e validar os cenarios de aceite.

## 8. Fora de escopo

- Implementar fluxo de aprovacao de ADR ou votos.
- Permitir que membros alterem o status de uma ADR criada por outra pessoa.
- Permitir que membros transferem autoria de ADR.
- Criar historico de revisoes de cada alteracao de ADR.
- Excluir ADRs fisicamente por administradores sem confirmacao.
- Permitir acesso a usuarios anonimos.

## 9. Decisoes

- ADR e uma entidade com autoria individual, seguindo o modelo das regras de review.
- O autor original continua sendo o criador mesmo que outro administrador edite ou exclua o registro.
- A politica RLS e a autoridade final; os controles visuais sao apenas uma melhoria de experiencia.
- O time selecionado continua sendo compartilhado com as demais telas e pode mudar por filtros ou preferencias sem alterar a autorizacao no banco.
