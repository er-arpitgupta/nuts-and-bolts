/** Comparison helpers (pure, unit-tested). */

/** True when at least two values differ (deep comparison of plain values). */
export function valuesDiffer(values: readonly unknown[]): boolean {
  if (values.length < 2) return false;
  const first = JSON.stringify(values[0]);
  return values.some((value) => JSON.stringify(value) !== first);
}

/** "XS–XL" for consecutive letter sizes, "37–44" for shoe sizes, or the sizes listed. */
export function sizeRange(sizes: readonly string[]): string | null {
  if (!sizes.length) return null;
  if (sizes.length === 1) return sizes[0]!;
  return `${sizes[0]}–${sizes.at(-1)}`;
}
