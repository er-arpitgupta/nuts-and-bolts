let sequence = 0;

/** Short unique id for client-created records, e.g. createId("quote") → "quote_lx2k9a_3". */
export function createId(prefix: string): string {
  sequence += 1;
  const random = Math.random().toString(36).slice(2, 6);
  return `${prefix}_${Date.now().toString(36)}${random}_${sequence}`;
}

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

/**
 * Human-readable document number: PREFIX-YYMMDD-NNNN (e.g. ORD-261216-0042). `taken` prevents
 * collisions with existing numbers; `random` is injectable for tests.
 */
export function createDocumentNumber(
  prefix: string,
  taken: Iterable<string> = [],
  now: Date = new Date(),
  random: () => number = Math.random
): string {
  const stamp = `${pad(now.getFullYear() % 100)}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const used = new Set(taken);
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const candidate = `${prefix}-${stamp}-${pad(Math.floor(random() * 10000), 4)}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${prefix}-${stamp}-${Date.now().toString(36).toUpperCase()}`;
}
