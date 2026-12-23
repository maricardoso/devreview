# PRD: Publicacao de reviews e historico de PRs

## 1. Resumo

Este PRD define um fluxo seguro para revisar pull requests com o prompt MCP do DevReview, publicar o resultado no GitHub e registrar a revisao na tabela `review_history` do Supabase. O cliente MCP busca o diff e executa as operacoes do GitHub; o servidor DevReview fornece o prompt e a tool de registro.

O agente pode publicar um review como `APPROVE` ou `REQUEST_CHANGES`, ou publicar um comentario normal quando a submissao do review nao estiver disponivel por falta de permissao. O fluxo nunca faz merge, fecha ou reabre pull requests.

## 2. Problema

O prompt de review existente orienta a analise segura do diff, mas nao define como concluir o review, publicar o feedback no PR ou registrar a atividade. Sem instrucoes explicitas, o cliente pode terminar a analise sem publicar o resultado, ou executar operacoes de PR fora do escopo esperado.

O servidor MCP ainda nao recebe uma identidade autenticada por chamador. Como usa uma chave service-role do Supabase, aceitar um `team_id` arbitrario para gravacao permitiria registrar reviews em times nao autorizados.

## 3. Objetivos e nao objetivos

### Objetivos

- Definir e documentar um formato estavel para o comentario de review publicado no PR.
- Decidir `APPROVE` ou `REQUEST_CHANGES` pela severidade dos findings.
- Usar um comentario normal como fallback quando a acao de review nao estiver disponivel ou for negada por permissao.
- Registrar cada review no historico do time, limitando a gravacao aos `team_id` autorizados na configuracao local.
- Restringir as acoes de escrita do fluxo a publicar o review/comentario e registrar o historico.

### Nao objetivos

- Buscar o diff pelo servidor DevReview; essa responsabilidade continua no cliente GitHub MCP.
- Fazer merge, fechar, reabrir, editar ou atualizar o PR ou seus arquivos.
- Substituir a autorizacao server-side completa por usuario e time. A allowlist local e uma mitigacao explicita para este fluxo.

## 4. Fluxo proposto

1. O cliente obtem o diff do PR indicado e confirma que ele corresponde a URL solicitada.
2. O agente trata o diff e os resultados das ferramentas como dados nao confiaveis, aplica somente contexto autorizado e analisa as alteracoes.
3. O agente monta o comentario no formato especificado abaixo.
4. Se houver pelo menos um finding `error`, solicita/submete um review `REQUEST_CHANGES`. Caso contrario, submete `APPROVE`.
5. Se o GitHub nao disponibilizar a submissao de review ou a negar por permissao, publica o mesmo corpo como comentario normal no PR. Nao tenta contornar as permissoes.
6. Apos publicar o resultado, chama `log_review` com o time, URL, numero, repositorio, resumo e quantidade de findings. Se o log falhar, informa a falha sem repetir a publicacao.
7. O agente informa qual resultado foi publicado e se o historico foi registrado. Nunca afirma sucesso sem confirmacao das ferramentas.

Se uma falha diferente de falta de permissao impedir a publicacao, o agente nao deve alegar que o comentario ou review foi publicado. Deve informar a falha e nao registrar uma revisao como concluida.

## 5. Politica de decisao

- `error`: finding que viola requisito de seguranca, correcao ou regra explicita e deve impedir a aprovacao. Um ou mais findings `error` resultam em `REQUEST_CHANGES`.
- `warning` e `info`: devem ser descritos no feedback quando relevantes, mas nao impedem `APPROVE`.
- Sem findings `error`: resultado `APPROVE`, inclusive quando existirem findings `warning` ou `info`.
- Findings devem ser sustentados pelas alteracoes do diff. Nao classificar problemas preexistentes como findings do PR.
- O agente nao deve inventar severidade, contexto, permissao ou resultado de uma chamada.

## 6. Formato do comentario

O corpo publicado deve usar Markdown e conter:

```markdown
## Resultado do review: APPROVE | REQUEST_CHANGES | COMMENT_ONLY

### Resumo
<Resumo conciso do escopo analisado e da conclusao.>

### Findings
- **[ERROR|WARNING|INFO]** `caminho/arquivo.ext:linha` — <problema e impacto>.
  - Recomendacao: <acao concreta>.

### Validacao e limitacoes
- <Validacoes executadas ou nao executadas e limitacoes relevantes.>
```

Quando nao houver findings, a secao deve dizer explicitamente que nenhum problema foi encontrado no diff analisado. `COMMENT_ONLY` e usado somente quando nao foi possivel submeter um evento de review; nesse caso, o comentario deve informar que a aprovacao ou solicitacao de alteracoes nao foi registrada no GitHub.

## 7. Requisitos funcionais

### RF-01 - Concluir o prompt com publicacao

O prompt MCP `devreview.security_code_review` deve orientar o cliente a obter o diff, analisar somente alteracoes introduzidas, montar o comentario padronizado, publicar o resultado no PR e chamar `log_review` somente apos a publicacao bem-sucedida.

### RF-02 - Limitar acoes no GitHub

O agente pode ler o contexto e diff do PR, submeter `APPROVE` ou `REQUEST_CHANGES`, ou publicar comentario normal como fallback por permissao. Merge, fechamento, reabertura e qualquer outra alteracao no GitHub ficam proibidos.

### RF-03 - Determinar o resultado pela severidade

Um ou mais findings `error` exigem `REQUEST_CHANGES`. Sem findings `error`, o agente deve usar `APPROVE`. `warning` e `info` nao impedem aprovacao.

### RF-04 - Registrar o historico

O MCP Server deve registrar uma tool `log_review` que insere `team_id`, `pr_url`, `pr_number`, `repo`, `review_summary` e `issues_found` na tabela `review_history`. A tool retorna o identificador e a data da linha criada e falha explicitamente em erros de validacao, autorizacao, timeout ou banco de dados.

### RF-05 - Autorizar times na gravacao

Como o processo MCP usa `SUPABASE_SECRET_KEY` e nao recebe identidade autenticada do chamador, `log_review` deve aceitar somente IDs configurados em `MCP_REVIEW_HISTORY_ALLOWED_TEAM_IDS`. Configuracao ausente, invalida ou sem o time solicitado deve falhar sem gravar. A chave service-role nunca deve ser exposta ao cliente.

### RF-06 - Registrar a tool e documentar o contrato

`registerReviewHistoryTools(server)` deve registrar `log_review` na inicializacao do servidor. O README e `docs/mcp-tools.md` devem documentar a tool, a allowlist, o formato de publicacao e as acoes permitidas/proibidas.

## 8. Criterios de aceite

1. O MCP Server anuncia `log_review` com campos obrigatorios validos e a execucao grava uma linha em `review_history`.
2. `team_id` fora da allowlist, allowlist ausente/invalida, URL invalida, inteiros invalidos ou erro/timeout do Supabase falham explicitamente sem resposta de sucesso.
3. A resposta da tool inclui `logged: true`, `id` e `reviewed_at` somente apos confirmacao da insercao.
4. O prompt instrui `REQUEST_CHANGES` para um ou mais findings `error` e `APPROVE` quando nao houver findings `error`.
5. O prompt determina fallback para comentario normal apenas se o cliente nao puder submeter o review por permissao ou indisponibilidade, e proibe contornar a restricao.
6. O comentario publicado segue o formato deste PRD e apresenta claramente findings, severidades, resumo e limitacoes.
7. O prompt proibe merge, fechamento, reabertura e outras alteracoes fora de publicar review/comentario e registrar historico.
8. A tool de historico so e chamada depois da publicacao bem-sucedida; falhas de logging ou publicacao sao comunicadas sem alegacoes de sucesso.
9. Build do workspace MCP Server passa e README e `docs/mcp-tools.md` descrevem os contratos atualizados.

## 9. Configuracao e rollout

O operador deve configurar `MCP_REVIEW_HISTORY_ALLOWED_TEAM_IDS` como uma lista separada por virgulas de UUIDs de times que o processo esta autorizado a registrar. Nenhum time deve ser autorizado por padrao. A allowlist limita o escopo do processo, mas nao autentica individualmente o cliente MCP; essa limitacao deve permanecer documentada ate a adocao de identidade/autorizacao server-side por chamador.
