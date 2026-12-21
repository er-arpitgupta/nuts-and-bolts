import type { CartLine } from "@/entities/cart";

/**
 * Puts a removed line back at its previous position ("Undo" in the removal toast). If the product
 * was added again in the meantime, the current line is kept.
 */
export function restoreLine(lines: readonly CartLine[], line: CartLine, index: number): CartLine[] {
  if (lines.some((current) => current.productId === line.productId)) return [...lines];
  const position = Math.min(Math.max(index, 0), lines.length);
  return [...lines.slice(0, position), line, ...lines.slice(position)];
}

/** Amount still missing for free standard shipping (0 once reached). */
export const missingForFreeShipping = (threshold: number, subtotal: number) =>
  Math.max(Math.round((threshold - subtotal) * 100) / 100, 0);
