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

## Pull requests

- Para PRs deste projeto, use `maricardoso/devreview` como repositorio de destino e `main` como base, salvo instrucao diferente do usuario.
- Nao direcione PRs para o repositorio pai `alura-cursos/devreview`, a menos que o usuario peça explicitamente.
- Ao criar PRs com GitHub CLI, informe `--repo maricardoso/devreview` explicitamente. A configuracao `gh repo set-default` e local ao clone e nao substitui essa garantia.
- Confirme que a branch de origem foi publicada em `origin` e inclua titulo e descricao. Crie como draft somente quando solicitado.

Exemplo:

```sh
gh pr create --repo maricardoso/devreview --base main --head docs/minha-alteracao --title "docs: minha alteracao" --body "Resumo das mudancas"
```

## Configuracao e dados

- Copie `.env.example` para `.env` na raiz para configurar o ambiente local. Nunca versione `.env`, tokens ou credenciais.
- Variáveis com prefixo `VITE_` ficam acessíveis no navegador. Nunca exponha `SUPABASE_SECRET_KEY` no frontend.
- Não execute `supabase start` nem `supabase db reset`; o projeto usa o Supabase hospedado.
- Mantenha configurações locais de MCP e credenciais fora do Git.
- Ao adicionar uma tool MCP que consulta uma tabela do Supabase, crie uma migration que conceda `select` nessa tabela ao role `service_role` e mantenha `grant usage on schema public to service_role`.
- Migrations que criem ou alterem tabelas usadas pelo MCP devem incluir os grants necessários. Não confie apenas no acesso herdado do papel ou em grants anteriores.

## Diretrizes de alteracao

- Mantenha as mudancas focadas e siga os padroes existentes no workspace afetado.
- Preserve a separacao entre frontend, servidor MCP e configuracao do Supabase.
- Ao alterar ferramentas MCP, mantenha a validacao de entradas e os formatos de resposta consistentes com as ferramentas existentes.
- Ao alterar nome, descricao, schema ou retorno de uma tool MCP, atualize `docs/mcp-tools.md` e o resumo de tools no `README.md`.
- Não substitua dados mockados por chamadas ao Supabase sem uma solicitação explícita e atualização da documentação relacionada.
