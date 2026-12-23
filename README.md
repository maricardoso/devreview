# DevReview

Ferramenta de code review assistida por IA — projeto base do Curso 5: MCP, Conectando o Agent ao Mundo Real.

## Stack

- **Frontend:** React 18, TypeScript, Vite, TailwindCSS, shadcn/ui, Redux Toolkit
- **Backend (construído durante o curso):** Node.js, @modelcontextprotocol/sdk, Zod
- **Banco de dados:** Supabase (PostgreSQL)

## Pré-requisitos

- Node.js 20+
- npm 10+
- Supabase CLI (`npm install -g supabase`)

## Como rodar o projeto

```bat
# 1. Instalar dependências
npm install

# 2. Criar o arquivo local de ambiente na raiz
copy .env.example .env

# 3. Iniciar o frontend
npm run dev
```

O `.env` da raiz centraliza `SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY`. Preencha localmente os placeholders do `.env.example`; o arquivo `.env` é ignorado pelo Git. O Vite expõe ao frontend somente a URL e a variável com prefixo `VITE_`; a secret key fica disponível apenas ao processo Node e nunca deve ser usada no navegador. O MCP server carrega o `.env` da raiz e usa a secret key para consultar o Supabase. O Supabase hospedado é o único banco usado pelo app; não execute `supabase start` nem `supabase db reset`.

No MCP server, `MCP_OPERATION_TIMEOUT_MS` define o timeout das operações em milissegundos (padrão `10000`), `ADR_CACHE_TTL_HOURS` define o tempo de vida do cache de buscas de ADR em horas (padrão `24`) e `MCP_REVIEW_HISTORY_ALLOWED_TEAM_IDS` limita os UUIDs de time autorizados para gravar reviews, em lista separada por vírgulas. A allowlist vazia não autoriza nenhum time.

Por enquanto, a migration `grant_web_anon_read_access` concede somente leitura às tabelas usadas pelo frontend, sem habilitar RLS. Como o papel `anon` pode ler todas as linhas dessas tabelas, qualquer pessoa com a publishable key pode consultar os dados; o filtro de time do frontend não restringe o acesso no banco. Use esta configuração apenas enquanto os dados forem públicos/de demonstração.

O app abre em `http://localhost:5173`.

## Comandos disponíveis na raiz

Todos os comandos seguintes devem ser executados na raiz do repositório:

```bat
npm install                         # instala as dependências dos workspaces
npm run dev                         # inicia o frontend
npm run build                       # compila o frontend
npm run mcp-server:dev              # compila o MCP Server em modo watch
npm run mcp-server:build            # compila o MCP Server
npm run mcp-server:start            # inicia o MCP Server por STDIO
npm run mcp-server:inspector        # abre o MCP Inspector com o servidor local
npm run seed:test-users                # provisiona membros de cada time e um membro Backend/Plataforma
```

## Supabase MCP (escopo do projeto)

O arquivo `.mcp.json` na raiz é a fonte única da configuração MCP do projeto e usa o formato portátil `mcpServers`, compatível com Claude Code e com o Copilot no VS Code. No VS Code, habilite a opção experimental `chat.mcp.workspaceRootConfig.enabled`, selecione o harness **Copilot** e inicie/autentique o servidor `supabase` pela interface de MCP Servers. A configuração aponta para o projeto Supabase hospedado, em modo somente leitura e com os grupos de ferramentas `database` e `docs`. A publishable key não autentica o Supabase MCP; a conexão hospedada usa OAuth.

O formato `.vscode/mcp.json` (`servers`) é legado para o harness Local e não é necessário para o Copilot atual. O `.mcp.json` permanece ignorado pelo Git, portanto a configuração é local a este clone e não altera as configurações globais nem o servidor `devreview-mcp` do MCP Inspector. Não adicione tokens ou senhas a arquivos versionados. Consulte a [documentação do Supabase MCP](https://supabase.com/docs/guides/ai-tools/mcp) e a [documentação do VS Code MCP](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) para detalhes.

### Limitar as ferramentas do GitHub MCP

O GitHub MCP pode disponibilizar muitas ferramentas ao mesmo tempo. Quando todas são apresentadas junto às ferramentas do DevReview, o agente precisa escolher entre um conjunto maior de opções, mesmo que a tarefa envolva apenas repositórios e pull requests. A configuração abaixo limita as ferramentas aos toolsets de repositórios e pull requests, em modo somente leitura.

No `.mcp.json` local, configure a entrada `github` assim:

```json
"github": {
  "type": "http",
  "url": "https://api.githubcopilot.com/mcp/x/repos/x/pull_requests/readonly"
}
```

O VS Code pode autenticar o servidor remoto do GitHub por OAuth; não é necessário configurar `GITHUB_PAT` para essa opção. O `.mcp.json` é ignorado pelo Git, portanto a configuração é local a este clone.

Depois de ativar o filtro, desconecte e reconecte o servidor GitHub MCP no VS Code para carregar novamente a lista de ferramentas. Se a lista não atualizar, feche e reabra o VS Code e confira a quantidade de ferramentas disponibilizadas ao agente.

## Executar apenas o frontend (`apps/web`)

Na raiz do repositório, pelo Prompt de Comando:

```bat
npm install
copy .env.example .env
npm run dev
```

Você também pode entrar diretamente na pasta da aplicação:

```bat
cd apps\web
npm install
npm run dev
```

O frontend fica disponível em `http://localhost:5173`.

## Executar o MCP Server mínimo no MCP Inspector

O MCP Server utiliza transporte STDIO e consulta os dados do Supabase. Configure `SUPABASE_URL` e `SUPABASE_SECRET_KEY` no `.env` da raiz antes de usar as tools que acessam o banco.

### Abrir o Inspector com a configuração local

No computador de desenvolvimento, o servidor está cadastrado no catálogo global do MCP Inspector:

```text
%USERPROFILE%\.mcp-inspector\mcp.json
```

Esse catálogo é local ao usuário e não é versionado no repositório. Para abrir o Inspector com essa configuração, execute na raiz do repositório pelo Prompt de Comando:

```bat
npm install
npm run mcp-server:build
npx @modelcontextprotocol/inspector@2.20.0 --config "%USERPROFILE%\.mcp-inspector\mcp.json"
```

Você também pode abrir o Inspector diretamente a partir do alias do repositório:

```bat
npm run mcp-server:build
npm run mcp-server:inspector
```

Quando a inicialização terminar, abra no navegador o endereço `http://127.0.0.1:6274` exibido no terminal. Se essa porta estiver ocupada, o Inspector pode falhar ou escolher outra porta; nesse caso, use o endereço que ele imprimir. No Inspector, selecione **devreview-mcp** e clique em **Connect**. O Inspector inicia o processo Node local por STDIO ao conectar; não é necessário iniciar `npm run start` em outro terminal.

Tools disponíveis:

- `[Config] devreview.list_teams_with_rules`: lista UUIDs e nomes dos times com regras cadastradas no Supabase.
- `[Review] devreview.list_rules`: lista regras do Supabase para um time, opcionalmente filtradas por categoria.
- `[Review] get_team_review_rules`: lista regras ativas do time por UUID, com filtro opcional por categoria, ordenadas por severidade e com limite configurável.
- `[ADR] search_team_adrs`: busca ADRs aceitas do time pelo título ou pela decisão.
- `[ADR] create_adr`: cria uma ADR em um time.
- `[ADR] update_adr`: atualiza título, contexto, decisão ou status de uma ADR.
- `[ADR] delete_adr`: exclui uma ADR pelo UUID.
- `[Dev] devreview.test_echo`: tool de diagnóstico para testar a integração MCP; devolve o texto normalizado e os metadados informados sem acessar o banco.
- `[Config] devreview.get_team_context`: retorna os dados do time armazenados no Supabase.
- `[Review] get_review_metrics`: retorna métricas de revisões do time no período informado.
- `[Review] list_team_pull_requests`: lista todos os PRs registrados no histórico de reviews do time.
- `[Review] log_review`: registra no Supabase uma review publicada; requer que o time esteja listado em `MCP_REVIEW_HISTORY_ALLOWED_TEAM_IDS`.

Prompt MCP disponível: `[Review] devreview.security_code_review`. Ele recebe `team_id` e `pr_url` obrigatórios, e orienta o cliente a obter o diff por uma ferramenta GitHub MCP. Com findings `error`, o agente solicita mudanças (`REQUEST_CHANGES`); sem findings `error`, aprova (`APPROVE`). Se a ação de review não estiver disponível ou for negada por permissão, publica um comentário normal. O único conteúdo escrito no GitHub é o review ou esse comentário; merge, fechar e reabrir PRs são proibidos. Depois de confirmar a publicação, o agente registra o histórico com `log_review`. O cliente precisa oferecer uma ferramenta que retorne o diff; caso contrário, o agente deve pedi-lo ao usuário. O prompt é uma mensagem selecionável pelo cliente, não uma mensagem de sistema nem uma autorização. Até a autorização server-side por time ser implementada, não use esse prompt para buscar dados de times; forneça somente contexto que o chamador já esteja autorizado a compartilhar. Consulte o [PRD do fluxo de publicação e histórico](docs/pr-review-publication-and-history-prd.md) e a [referência das tools MCP](docs/mcp-tools.md) para detalhes e o formato do comentário.

Consulte a [referência das tools MCP](docs/mcp-tools.md) para os argumentos aceitos, formatos de resposta e exemplos.

Para encerrar, volte ao terminal do Inspector e pressione `Ctrl+C`.

### Cadastrar manualmente

Se o catálogo local não existir (por exemplo, em outro computador), adicione o servidor pela interface do Inspector. Configure:

1. Selecione **STDIO** como transporte.
2. Em **Command**, informe `node`.
3. Em **Arguments**, informe o caminho absoluto:

```text
<caminho-do-repositorio>\apps\mcp-server\build\index.js
```

4. Configure o diretório de trabalho como a raiz do repositório.
5. Clique em **Connect**.

O caminho deste clone é `D:\GitHub\Mariana\devreview\apps\mcp-server\build\index.js`.

### Iniciar o servidor sem o Inspector

Para executar somente o servidor pelo Prompt de Comando:

```bat
npm run mcp-server:build
npm run mcp-server:start
```

Esse comando inicia o processo STDIO e aguarda um cliente MCP; ele não abre uma página web.

Requisitos desta etapa:

- `@modelcontextprotocol/sdk`
- `@supabase/supabase-js`
- `dotenv`
- `zod`
- TypeScript
- O servidor carrega o `.env` da raiz e requer `SUPABASE_URL` e `SUPABASE_SECRET_KEY` para as tools de regras e contexto.
- As tools de regras e contexto consultam o Supabase hospedado.

## Documentação

- [PRD do MVP do MCP Server](docs/mcp-server-mvp-prd.md): escopo, requisitos e critérios de validação.

## Estrutura

```
devreview/
├── apps/
│   ├── web/          # Frontend React
│   └── mcp-server/   # MCP Server (construído durante o curso)
├── supabase/         # Configuração, migrations e seed data
└── docs/             # Documentação versionada do projeto
```
