export const PAGE_SIZE_OPTIONS = [12, 24, 48, 96] as const;

export const totalPagesFor = (totalItems: number, pageSize: number): number =>
  Math.max(1, Math.ceil(Math.max(totalItems, 0) / Math.max(pageSize, 1)));

export const clampPage = (page: number, totalPages: number): number =>
  Math.min(Math.max(Math.floor(Number(page)) || 1, 1), Math.max(totalPages, 1));

export function paginate<T>(items: readonly T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

/**
 * Page buttons with gaps: pageRange(6, 20) → [1, "gap", 5, 6, 7, "gap", 20].
 * Always shows the first, last, current and `siblings` pages around the current one.
 */
export function pageRange(current: number, total: number, siblings = 1): Array<number | "gap"> {
  const pages = new Set<number>([1, total]);
  for (let page = current - siblings; page <= current + siblings; page += 1) {
    if (page >= 1 && page <= total) pages.add(page);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const result: Array<number | "gap"> = [];
  sorted.forEach((page, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && page - previous === 2) result.push(previous + 1);
    else if (previous !== undefined && page - previous > 2) result.push("gap");
    result.push(page);
  });
  return result;
}

/** "Showing 13–24 of 194" numbers. */
export function rangeOf(page: number, pageSize: number, total: number) {
  if (total === 0) return { from: 0, to: 0, total };
  const from = (page - 1) * pageSize + 1;
  return { from, to: Math.min(page * pageSize, total), total };
}
