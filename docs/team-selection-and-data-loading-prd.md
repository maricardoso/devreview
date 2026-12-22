# DevReview - PRD de selecao de time e carregamento de dados

**Status:** Primeiro incremento em implementacao
**Idioma:** Portugues (Brasil)
**Publico:** desenvolvedores, agentes de IA e revisores
**Repositorio:** `maricardoso/devreview`

## 1. Resumo

Este PRD define como a aplicacao web permite escolher um time e carregar os dados associados a ele. A selecao deve ser compartilhada entre as telas, substituindo o identificador fixo de time no frontend.

## 2. Problema

O frontend usa atualmente um `TEAM_ID` constante. Com isso, as telas de inicio, regras, historico e ADRs nao permitem consultar os dados de outro time.

## 3. Objetivos

- Listar os times existentes no Supabase.
- Permitir selecionar um time em qualquer tela que dependa dele.
- Carregar os dados somente depois que um time for selecionado.
- Preservar a selecao durante a navegacao entre telas.
- Evitar que dados de uma selecao anterior aparecam durante a troca de time.

## 4. Fora de escopo

- Criar login ou associar usuarios a times.
- Definir autorizacao ou isolamento de dados por usuario.
- Habilitar RLS nesta etapa.
- Substituir a publishable key por uma chave secreta no navegador.
- Alterar as operacoes de escrita existentes.

## 5. Requisitos funcionais

### RF-01 - Listar times

Ao abrir a aplicacao, consultar `public.teams` e ordenar os resultados pelo nome.

**Criterios de aceite**

- O seletor apresenta os times retornados pelo Supabase.
- Durante a consulta, o seletor indica que os times estao carregando.
- Erros ao consultar os times sao exibidos pela mensagem global de erro.

### RF-02 - Selecao compartilhada

Exibir um seletor de time no cabecalho compartilhado das telas Inicio, Regras de Review, Historico e ADRs.

**Criterios de aceite**

- Nenhum time e selecionado automaticamente.
- A tela orienta a selecionar um time antes de carregar os dados.
- A selecao permanece ao navegar entre as quatro telas.

### RF-03 - Carregar dados sob demanda

Ao selecionar um time, consultar somente os registros associados ao seu ID:

- Inicio: regras, historico e ADRs.
- Regras de Review: regras.
- Historico: historico de reviews.
- ADRs: ADRs.

**Criterios de aceite**

- As telas nao fazem consultas de dados do time antes da selecao.
- Ao trocar o time, as consultas usam o novo ID e os dados anteriores nao permanecem visiveis.
- Os estados vazios e erros continuam sendo apresentados de forma compreensivel.

## 6. Requisitos de seguranca e RLS

O seletor define o contexto de exibicao, **nao** uma autorizacao. Sem login ou associacao de usuarios a times, o banco nao tem uma identidade de usuario para distinguir quem pode consultar cada time.

Nesta etapa, o frontend usa a publishable key e o acesso depende dos grants/policies configurados no Supabase. A chave secreta deve permanecer no servidor. Enquanto RLS estiver desabilitado e `anon` tiver `SELECT`, qualquer pessoa com a publishable key podera consultar todas as linhas dessas tabelas; o filtro no frontend nao restringe o acesso no banco.

Antes de habilitar RLS, deve ser decidido se os dados dos times sao publicos. Se nao forem, sera necessario definir uma identidade confiavel e uma regra de autorizacao no banco ou em um backend; escolher um time na interface nao substitui essa protecao.

## 7. Validacao

- Confirmar que os times aparecem no seletor.
- Confirmar que nenhuma consulta de regras, historico ou ADRs ocorre antes da selecao.
- Selecionar um time e verificar que as quatro telas mostram apenas os dados retornados para seu ID.
- Trocar de time e confirmar que os dados e erros da selecao anterior nao ficam visiveis.
- Confirmar que falhas ao listar times ou carregar dados sao exibidas na interface.

## 8. Seed de validacao

O arquivo [supabase/seed.sql](../supabase/seed.sql) deve manter o time Frontend e incluir os times mock Backend e Plataforma, cada um com regras, historico de reviews e ADRs proprios.

| Time | ID fixo | Regras | Reviews | ADRs |
| --- | --- | ---: | ---: | ---: |
| Frontend | `11111111-1111-1111-1111-111111111111` | 8 | 6 | 5 |
| Backend | `22222222-2222-2222-2222-222222222222` | 3 | 2 | 2 |
| Plataforma | `33333333-3333-3333-3333-333333333333` | 3 | 1 | 1 |

Esses dados permitem verificar que a selecao troca os resultados entre times. Sao fixtures de desenvolvimento/teste e nao devem ser usados como dados de producao.

O seed deve poder ser executado novamente sem duplicar registros: usar o ID fixo para times e verificar a existencia por `(team_id, rule)`, `(team_id, pr_url)` e `(team_id, title)` para regras, reviews e ADRs, respectivamente.
