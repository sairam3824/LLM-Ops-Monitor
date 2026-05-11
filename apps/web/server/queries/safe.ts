export async function safe<T>(label: string, fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error(`${label} failed, using fallback.`, error);
    return fallback;
  }
}

export function pgResultFallback<TRow>(rows: TRow[]) {
  return {
    command: 'SELECT',
    rowCount: rows.length,
    oid: 0,
    fields: [],
    rows,
  };
}
