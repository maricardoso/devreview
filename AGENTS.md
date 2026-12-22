# Instruções para agentes

## Visao geral

- Este repositório usa npm workspaces: o frontend fica em `apps/web` e o servidor MCP em `apps/mcp-server`.
- O frontend usa React, TypeScript e Vite. O servidor MCP é um processo Node.js em TypeScript que usa transporte STDIO.
- O Supabase hospedado é o banco usado pelo app. As tools MCP atuais usam dados mockados.

## Desenvolvimento

- Instale as dependencias na raiz com `npm install`.
- Para executar o frontend, use `npm run dev` na raiz.
- Para compilar o frontend, use `npm run build` na raiz.
- Para compilar o servidor MCP, use `npm run build --workspace apps/mcp-server`.
- Para iniciar o servidor MCP compilado, use `npm run start --workspace apps/mcp-server`.
- Não presuma que existem testes automatizados: consulte os scripts do `package.json` antes de escolher validações.
- Depois de alterar um workspace, execute pelo menos a verificação de build correspondente.

## Configuracao e dados

- Copie `.env.example` para `.env` na raiz para configurar o ambiente local. Nunca versione `.env`, tokens ou credenciais.
- Variáveis com prefixo `VITE_` ficam acessíveis no navegador. Nunca exponha `SUPABASE_SECRET_KEY` no frontend.
- Não execute `supabase start` nem `supabase db reset`; o projeto usa o Supabase hospedado.
- Mantenha configurações locais de MCP e credenciais fora do Git.

## Diretrizes de alteracao

- Mantenha as mudancas focadas e siga os padroes existentes no workspace afetado.
- Preserve a separacao entre frontend, servidor MCP e configuracao do Supabase.
- Ao alterar ferramentas MCP, mantenha a validacao de entradas e os formatos de resposta consistentes com as ferramentas existentes.
- Não substitua dados mockados por chamadas ao Supabase sem uma solicitação explícita e atualização da documentação relacionada.
