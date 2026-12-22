# DevReview - PRD do MVP do MCP Server

**Status:** Rascunho para implementacao do estado minimo util  
**Idioma:** Portugues (Brasil)  
**Publico:** agentes de IA, desenvolvedores e revisores humanos  
**Repositorio:** `maricardoso/devreview`

## 1. Resumo executivo

Este PRD define exclusivamente o primeiro incremento funcional do DevReview: um servidor MCP minimo, local e exploravel no MCP Inspector.

Nesta etapa, o projeto nao deve implementar um code review completo, integracao produtiva com GitHub, persistencia Supabase no MCP ou deploy remoto.

O resultado esperado e:

1. Um servidor MCP configurado com `@modelcontextprotocol/sdk`.
2. Comunicacao por STDIO.
3. Dados locais e mocks.
4. Tools com entradas validadas por Zod.
5. Descoberta e execucao das tools pelo MCP Inspector.
6. Uma base organizada para integrar o MCP Server do Supabase e tools reais em incrementos posteriores.

## 2. Objetivo

Entregar um servidor MCP local, demonstravel e seguro que permita explorar conceitos de tools, schemas, STDIO e MCP Inspector.

### Objetivos mensuraveis

- O servidor inicia por STDIO sem banco ou rede.
- Todas as tools possuem schemas Zod.
- Pelo menos uma tool consulta dados mockados.
- Pelo menos uma tool aceita argumentos validados.
- O MCP Inspector lista e executa as tools.
- Entradas invalidas sao rejeitadas antes da execucao.
- O pacote `apps/mcp-server` compila com TypeScript.

### Fora de escopo

- Code review assistido por LLM.
- Persistencia automatica no Supabase.
- CRUD completo no frontend.
- Integracao direta com GitHub.
- HTTP, SSE, deployment ou exposicao remota.
- Autenticacao de usuario e multi-tenancy.
- Tools completas para todas as entidades do banco.
- Integracao real com o MCP Server do Supabase nesta fase.
- Uso de secrets ou dados reais.

## 3. Usuarios e cenarios

### Desenvolvedor do MCP

- Inicia o servidor localmente.
- Confere a configuracao pelo MCP Inspector.
- Explora discovery de tools.
- Testa argumentos validos e invalidos.
- Aprende como tool, schema e resposta MCP se relacionam.

### Agente de IA

- Descobre as tools oferecidas pelo servidor.
- Envia argumentos conforme o schema.
- Consulta dados mockados.
- Recebe respostas estruturadas.
- Nao usa Supabase ou rede nesta fase.

## 4. Estado atual verificado

### Implementado no repositorio

- Monorepo npm com workspaces `apps/web` e `apps/mcp-server`.
- Frontend React e Supabase existentes.
- Schema de banco com times, regras, historico e ADRs.
- Dados seed do time Frontend.
- `apps/mcp-server/package.json` ja inclui:
  - `@modelcontextprotocol/sdk`
  - `@supabase/supabase-js`
  - `zod`
- TypeScript configurado no MCP Server.
- Scripts `build`, `dev` e `inspector` ja definidos.

### Pendente

- Substituir `apps/mcp-server/src/index.ts`, que atualmente contem apenas comentarios.
- Configurar e testar o transporte STDIO.
- Criar schemas Zod das tools.
- Criar dados mockados locais.
- Registrar tools no servidor.
- Validar o servidor no MCP Inspector.

## 5. Requisitos funcionais

### RF-01 - Inicializacao por STDIO

O servidor deve iniciar como processo local por STDIO.

Criterios de aceite:

- O servidor nao abre porta HTTP nesta fase.
- O MCP Inspector inicia o processo com o comando configurado.
- O canal STDIO transporta as mensagens JSON-RPC.
- Logs operacionais nao contaminam o canal JSON-RPC.
- O processo permanece ativo enquanto houver conexao.

### RF-02 - Registro MCP

O servidor deve usar `@modelcontextprotocol/sdk` para:

- Instanciar o servidor.
- Registrar tools.
- Responder a listagens.
- Responder a invocacoes.
- Conectar-se pelo transporte STDIO.

Criterios de aceite:

- O Inspector descobre o servidor.
- O Inspector lista as tools registradas.
- O Inspector executa tools validas.
- O servidor responde a erros sem encerrar o processo.

### RF-03 - Tools iniciais

Tools obrigatorias:

| Tool | Entrada | Resultado |
|---|---|---|
| `devreview.list_rules` | Categoria opcional | Regras mockadas |
| `get_team_review_rules` | `team_id` (UUID) | Regras mockadas ativas do time, agrupadas por categoria e severidade |
| `devreview.echo` | Texto nao vazio e metadados opcionais | Echo estruturado |

Tool recomendada:

| Tool | Entrada | Resultado |
|---|---|---|
| `devreview.get_team_context` | Nenhuma | Identidade e resumo do time mockado |

Criterios de aceite:

- As tools aparecem no MCP Inspector.
- Cada tool possui nome, descricao e schema de argumentos.
- `get_team_review_rules` valida `team_id` como UUID, retorna somente regras ativas e as agrupa por categoria e severidade.
- Os dados sao deterministas.
- A resposta usa conteudo textual ou JSON estruturado reconhecivel pelo MCP.
- Nenhuma tool acessa banco ou rede nesta fase.

### RF-04 - Validacao com Zod

Todas as entradas das tools devem ser validadas por Zod.

Schemas esperados:

- Texto nao vazio.
- Categoria opcional:
  - `style`
  - `architecture`
  - `security`
  - `performance`
- Metadados opcionais como objeto simples.

Criterios de aceite:

- Entradas invalidas sao rejeitadas antes da execucao.
- O erro informa o campo invalido.
- Os schemas possuem tipos inferidos pelo TypeScript.
- O MCP nao usa `as any` para mascarar argumentos invalidos.

### RF-05 - Dados mockados

Os mocks devem representar o contexto existente no repositorio:

- Time demo com ID:
  `11111111-1111-1111-1111-111111111111`.
- Regras por categoria e severidade.
- Opcionalmente uma ADR ou review mockada para demonstracao.

Criterios de aceite:

- Os mocks ficam em modulo ou pasta dedicada.
- Os dados nao dependem de Supabase, rede ou arquivos `.env`.
- Os dados podem mudar sem alterar o contrato da tool.
- As respostas sao reproduziveis.

### RF-06 - MCP Inspector

O servidor deve estar configurado para exploracao no MCP Inspector.

Comando de referencia previsto:

```bat
npm run build
npx @modelcontextprotocol/inspector apps/mcp-server/build/index.js
```

Criterios de aceite:

- A configuracao inicia o servidor por STDIO.
- As tools sao listadas no Inspector.
- Os argumentos podem ser informados pela interface.
- As respostas podem ser conferidas no Inspector.

### RF-07 - Tratamento de erros

O servidor deve distinguir entradas invalidas e erros internos.

Criterios de aceite:

- Erros Zod nao retornam stack traces.
- Erros internos usam mensagens claras e seguras.
- Nenhuma credencial ou chave aparece em resposta ou log.
- O servidor continua ativo apos erro controlado.

## 6. Contratos de dados

### TeamContextMock

```ts
interface TeamContextMock {
  teamId: string;
  teamName: string;
  summary: string;
}
```

### ReviewRuleMock

```ts
interface ReviewRuleMock {
  id: string;
  teamId: string;
  category: "style" | "architecture" | "security" | "performance";
  rule: string;
  severity: "error" | "warning" | "info";
  active: boolean;
}
```

### EchoInput

```ts
interface EchoInput {
  text: string;
  metadata?: Record<string, string>;
}
```

## 7. Arquitetura requerida

```text
MCP Inspector
    |
    | STDIO / JSON-RPC
    v
apps/mcp-server
    |
    | apenas neste MVP
    v
dados mocks locais
```

Dependencias permitidas nesta fase:

- `@modelcontextprotocol/sdk`.
- `zod`.
- Pacotes Node padrao.

Dependencias existentes, mas nao utilizadas nesta fase:

- `@supabase/supabase-js`.
- Arquivos `.env`.

Restricoes:

- Nao iniciar servidor HTTP.
- Nao executar queries ao Supabase.
- Nao versionar secrets.
- Nao duplicar logica em paralelo no frontend.
- Nao importar codigo web no servidor MCP.
- Manter o servidor pequeno e deterministico.

## 8. Nao-funcionais

### Usabilidade

- Tools com nomes claros.
- Descricoes simples e objetivas.
- Schemas pequenos e legiveis.
- Respostas facilmente inspeccionaveis no Inspector.

### Confiabilidade

- Dados mockados deterministas.
- Validacao antes da execucao.
- Erros controlados.
- Processo encerrado somente por falha nao recuperavel.

### Seguranca

- Nenhum secret necessario.
- Nenhum log de payload sensivel.
- Nenhum acesso ao sistema de arquivos fora do processo minimo necessario.
- Nenhuma execucao de codigo recebido em argumento.

### Manutenibilidade

- Separar schemas, mocks e registro das tools.
- Preservar tipagem TypeScript.
- Nao acoplar mocks diretamente ao ponto de entrada.
- Usar estrutura simples suficiente para a etapa de estudo.

## 9. Plano de implementacao por agentes

### Fase 1 - Estrutura do servidor

- Implementar o ponto de entrada em `apps/mcp-server/src/index.ts`.
- Configurar `McpServer`.
- Configurar transporte STDIO.
- Garantir que stdout seja reservado ao protocolo.

### Fase 2 - Schemas e mocks

- Criar schemas Zod com Zod.
- Criar modulo de dados mockados.
- Definir tipos inferidos pelos schemas.
- Reutilizar enums existentes do projeto quando aplicavel.

### Fase 3 - Tools

- Registrar `devreview.list_rules`.
- Registrar `devreview.echo`.
- Registrar `devreview.get_team_context`, se desejado.
- Validar argumentos antes de processar.
- Retornar resultados estruturados.

### Fase 4 - Inspector

- Compilar o servidor.
- Executar o MCP Inspector.
- Confirmar discovery das tools.
- Testar argumentos validos.
- Testar argumentos invalidos.

### Fase 5 - Qualidade minima

- Adicionar testador unitario apenas para schemas, se ja houver framework no projeto.
- Validar o build MCP.
- Validar pelo menos uma execucao real no Inspector.
- Documentar o comando de inicio no README.

## 10. Criterios de encerramento

O MVP sera considerado pronto quando:

- `npm install` instala o monorepo.
- `npm run build -w apps/mcp-server` compila o servidor.
- O MCP Inspector inicia o servidor por STDIO.
- Todas as tools obrigatorias sao listadas.
- Todas as tools possuem schemas Zod.
- A tool de regras filtra mocks por categoria.
- A tool echo valida texto nao vazio.
- A tool echo rejeita argumentos invalidos.
- Nenhum `.env` ou secret e necessario.
- Nenhuma query Supabase e executada.
- Nenhum servidor HTTP e iniciado.

## 11. Validacao

### Tools

- Listagem sem argumentos.
- Filtro por categoria valida.
- Categoria invalida rejeitada.
- `team_id` invalido rejeitado.
- `get_team_review_rules` retorna somente regras ativas, agrupadas por categoria e severidade, para o time mockado; outro UUID valido resulta em agrupamento vazio.
- Echo com texto valido.
- Echo com texto vazio rejeitado.
- Metadados opcionais validos e invalidos.

### Transporte

- Inicializacao via STDIO.
- Descoberta no Inspector.
- Invocacao valida no Inspector.
- Invocacao invalida no Inspector.
- Encerramento controlado do processo.

### Build

- `npm run build -w apps/mcp-server`.
- Verificacao de que `apps/mcp-server/build/index.js` existe.
- Execucao com o Inspector.

## 12. Comandos de referencia

```bat
npm install
npm run build -w apps/mcp-server
npx @modelcontextprotocol/inspector apps/mcp-server/build/index.js
```

Comando alternativo definido no pacote:

```bat
cd apps\mcp-server
npm run inspector
```

## 13. Checklist para agentes

Antes de implementar:

1. Ler este PRD.
2. Confirmar que a tarefa se limita ao servidor MCP minimo.
3. Nao implementar CRUD Supabase nesta etapa.
4. Nao implementar code review por LLM.
5. Usar STDIO, Zod e dados mocks.
6. Preservar os scripts existentes do pacote.
7. Executar o menor conjunto de validacao aplicavel.

Ao concluir:

1. Informar arquivos alterados.
2. Informar tools implementadas.
3. Informar schemas Zod adicionados.
4. Informar validacao no Inspector.
5. Informar pendencias ou limitacoes explicitas.
