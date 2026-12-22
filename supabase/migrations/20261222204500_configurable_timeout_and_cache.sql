update public.adrs
set decision = 'Usar chave hashada por time e entrada de consulta no Supabase. O TTL é configurável pela variável ADR_CACHE_TTL_HOURS, com 24 horas como padrão.'
where title = 'Estratégia de cache para resultados de review';

update public.adrs
set decision = 'Aplicar timeout às consultas externas do servidor MCP. O limite é configurável pela variável MCP_OPERATION_TIMEOUT_MS, com 10000 ms como padrão, e o limite expirado gera uma falha explícita.'
where title = 'Timeout para integrações externas';
