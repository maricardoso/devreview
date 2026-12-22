const DEFAULT_TIMEOUT_MS = 10_000;

export function getOperationTimeoutMs(): number {
  const configured = process.env.MCP_OPERATION_TIMEOUT_MS;
  if (!configured) return DEFAULT_TIMEOUT_MS;

  const timeoutMs = Number(configured);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1) {
    throw new Error(
      "MCP_OPERATION_TIMEOUT_MS deve ser um inteiro maior ou igual a 1."
    );
  }
  return timeoutMs;
}

export async function withTimeout<T>(
  operation: PromiseLike<T>,
  timeoutMs = getOperationTimeoutMs()
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error(`Operação excedeu o timeout de ${timeoutMs} ms.`)),
      timeoutMs
    );
  });

  try {
    return await Promise.race([Promise.resolve(operation), timeout]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
