# Referência das tools MCP

O servidor MCP oferece as tools abaixo pelo transporte STDIO. Os schemas de entrada são validados com Zod e as respostas são entregues como conteúdo textual JSON. As tools de regras e contexto usam dados locais mockados; `devreview.echo` apenas valida e devolve os argumentos. Nenhuma tool acessa o Supabase ou a rede.

Os nomes, descrições e schemas anunciados aos clientes MCP são definidos junto ao registro das tools em `apps/mcp-server/src/tools/`. Esta página documenta os contratos e exemplos para usuários e agentes.

## `devreview.list_rules`

Lista as regras mockadas do time demo.

### Entrada

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `category` | `style \| architecture \| security \| performance` | Não | Filtra as regras pela categoria. Se omitido, retorna todas. |

### Resposta

Objeto JSON com `teamId`, `count` e `rules` (array de regras). Cada regra contém `id`, `teamId`, `category`, `rule`, `severity` e `active`.

Exemplo de chamada:

```json
{ "category": "security" }
```

Exemplo de resposta:

```json
{
  "teamId": "11111111-1111-1111-1111-111111111111",
  "count": 1,
  "rules": [
    {
      "id": "rule-security-001",
      "teamId": "11111111-1111-1111-1111-111111111111",
      "category": "security",
      "rule": "Nunca expor chaves de API ou tokens em codigo-fonte",
      "severity": "error",
      "active": true
    }
  ]
}
```

## `get_team_review_rules`

Retorna as regras ativas do time indicado, agrupadas por categoria e severidade.

### Entrada

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `team_id` | UUID | Sim | ID do time. O time mockado deste projeto usa `11111111-1111-1111-1111-111111111111`. |
| `category` | `style \| architecture \| security \| performance \| ""` | Não | Filtra pela categoria. Omitido ou vazio significa todas as categorias. |
| `severity` | `error \| warning \| info \| ""` | Não | Filtra pela severidade. Omitido ou vazio significa todas as severidades. |
| `limit` | inteiro de 1 a 50 | Não | Quantidade máxima de regras; padrão `20`. |

`team_id` precisa ser um UUID válido. Para um UUID válido sem regras mockadas, a tool retorna `count: 0` e `rules_by_category: {}`. Regras inativas nunca são incluídas.

### Resposta

Objeto JSON com `team_id`, `count` e `rules_by_category`, um mapa de categoria para severidade para arrays de regras.

Exemplo de chamada:

```json
{
  "team_id": "11111111-1111-1111-1111-111111111111",
  "category": "security",
  "severity": "error",
  "limit": 10
}
```

Exemplo de resposta:

```json
{
  "team_id": "11111111-1111-1111-1111-111111111111",
  "count": 1,
  "rules_by_category": {
    "security": {
      "error": [
        {
          "id": "rule-security-001",
          "teamId": "11111111-1111-1111-1111-111111111111",
          "category": "security",
          "rule": "Nunca expor chaves de API ou tokens em codigo-fonte",
          "severity": "error",
          "active": true
        }
      ]
    }
  }
}
```

## `devreview.echo`

Valida e devolve texto com metadados opcionais, para demonstrar entradas e validação.

### Entrada

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `text` | string não vazia | Sim | O texto é removido de espaços no início e no fim; se ficar vazio, a validação falha. |
| `metadata` | objeto de valores string | Não | Metadados opcionais. |

### Resposta

Objeto JSON com `text` e `metadata`. Se `metadata` for omitido, a resposta contém `{}`.

Exemplo de chamada:

```json
{
  "text": "Revisão concluída",
  "metadata": { "source": "inspector" }
}
```

Exemplo de resposta:

```json
{
  "text": "Revisão concluída",
  "metadata": { "source": "inspector" }
}
```

## `devreview.get_team_context`

Não recebe argumentos. Retorna o contexto mockado do time demo como objeto JSON com `teamId`, `teamName` e `summary`.

Exemplo de resposta:

```json
{
  "teamId": "11111111-1111-1111-1111-111111111111",
  "teamName": "Frontend",
  "summary": "Time responsavel pela interface do DevReview e pelos padroes de frontend."
}
```

## Validação e erros

Os schemas rejeitam argumentos inválidos antes da execução: categoria ou severidade fora dos valores aceitos, UUID inválido, limite fora do intervalo ou texto vazio. Os detalhes e as mensagens de validação são definidos nos schemas Zod de cada tool.
