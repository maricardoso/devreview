# PRD: Preferencia de time padrao e autoria das regras

**Status:** Requisitos aprovados para implementacao

**Idioma:** Portugues (Brasil)

**Repositorio:** `maricardoso/devreview`

## 1. Objetivo

Definir a selecao automatica do time ao entrar no DevReview e permitir que membros mantenham regras nos seus times sem alterar regras pertencentes a outras pessoas.

Este documento complementa o [PRD de acesso por usuario e administracao de times](./user-access-and-team-management-prd.md).

## 2. Preferencia de time

### Requisitos

- A selecao de time e compartilhada entre Inicio, Regras, Historico e ADRs.
- Ao autenticar, carregar o time padrao do usuario e seleciona-lo automaticamente nos filtros.
- Se o usuario tiver somente um time acessivel, seleciona-lo automaticamente.
- Se houver varios times e nenhuma preferencia salva, selecionar o primeiro time pela ordenacao da lista e salva-lo como padrao inicial.
- Persistir a preferencia por usuario para as sessoes seguintes.
- Disponibilizar uma tela “Minhas configurações” mostrando os times acessiveis e qual esta definido como padrao, permitindo trocar essa preferencia.
- Administradores podem escolher como padrao qualquer time que possam consultar; membros somente um time ao qual estejam associados.
- Uma preferencia que a conta nao possa mais acessar nao deve conceder acesso: selecionar um time permitido como alternativa.

### Criterios de aceite

1. Ao entrar com uma conta de membro vinculada a um time, todas as telas iniciam com esse time selecionado.
2. Ao entrar com uma conta vinculada a varios times, a preferencia salva e selecionada; sem preferencia, a primeira opcao vira o padrao inicial e o usuario pode troca-la nas configuracoes.
3. Alterar o time selecionado no filtro nao altera a preferencia ate o usuario acionar “Definir como time padrao” ou troca-la nas configuracoes.
4. A preferencia persiste depois de sair e entrar novamente.
5. Um membro nao consegue salvar como padrao um time ao qual nao esta associado, mesmo chamando a API diretamente.
6. Revogar uma associacao nao permite continuar consultando aquele time por meio de uma preferencia antiga.
7. A tela de configuracoes lista somente os times permitidos pela sessao e destaca o padrao atual.

### Dados e autorizacao

- Armazenar `user_id`, `default_team_id` e `updated_at` em `user_preferences`.
- Habilitar RLS na tabela.
- Cada usuario pode ler e editar somente a propria preferencia.
- O banco valida que o time selecionado esta entre os times acessiveis ao usuario; administradores podem selecionar qualquer time ativo ou arquivado que consigam consultar.

## 3. Propriedade e CRUD de regras

### Requisitos

- Toda regra criada durante uma sessao autenticada fica vinculada ao ID e ao e-mail do criador, definidos pelo banco.
- Administradores podem criar, editar e excluir regras de qualquer time.
- Membros podem criar regras nos times associados e editar ou excluir somente as regras que criaram.
- O criador pode definir a regra como ativa ou inativa na criacao e alterar esse status ao edita-la.
- Membros podem consultar as demais regras dos seus times, mas nao podem modifica-las.
- Regras de seed ou registros antigos sem criador devem pertencer ao administrador, nunca a um membro.
- O criador de uma regra nao pode ser alterado pelo cliente em uma atualizacao.

### Criterios de aceite

1. Uma regra nova criada por membro exibe seu e-mail como autora.
2. O membro consegue editar e excluir a propria regra enquanto continuar associado ao time.
3. Outro membro do mesmo time nao consegue editar nem excluir essa regra.
4. Membros nao conseguem criar regras em times aos quais nao pertencem.
5. Administradores conseguem executar CRUD em qualquer regra.
6. Regras de seed sem autor sao atribuídas a um administrador e nao ficam editaveis por membros.
7. Uma tentativa de alterar `created_by` ou `created_by_email` durante update e ignorada pelo trigger do banco.
8. O status ativo/inativo pode ser definido na criacao e alterado na edicao da regra.

### RLS

- Leitura: membro associado ao time; administrador em qualquer time.
- Insercao: administrador ou membro associado, com `created_by = auth.uid()` para membro.
- Atualizacao e exclusao: administrador ou criador autenticado da regra, desde que continue associado ao time.
- O banco permanece como autoridade final; ocultar botoes na interface nao substitui as politicas RLS.

## 4. Validacao

Usar as contas e os times de teste descritos no seed:

- Admin: consulta e altera regras de todos os times.
- Membro do Frontend: cria uma regra propria; nao altera regras do admin ou de outros membros.
- Membro do Backend e da Plataforma: validam a separacao por time.
- `member-backend-plataforma@devreview.test`: membro associado a Backend e Plataforma, valida a selecao e persistencia do time padrao.
