export async function withTimeout<T>(
  operation: PromiseLike<T>,
  timeoutMs = 10_000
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
