/** The most suggestions of each kind the search box shows (override per instance with `limits`). */
export interface SuggestionLimits {
  categories: number;
  products: number;
  recent: number;
}

export const SUGGESTION_LIMITS: SuggestionLimits = { categories: 3, products: 5, recent: 5 };

/** One suggestion row: 40 px thumbnail plus 8 px padding above and below. */
const SUGGESTION_ROW_PX = 56;
/** Panel padding and border, the "Recent searches" heading and the "See all" divider. */
const PANEL_CHROME_PX = 56;
const VIEWPORT_MARGIN_PX = 16;

/** Suggestion rows that fit above or below `anchor` (whichever has more room). */
export function rowsThatFit(anchor: Element): number {
  const rect = anchor.getBoundingClientRect();
  const room = Math.max(window.innerHeight - rect.bottom, rect.top) - VIEWPORT_MARGIN_PX;
  return Math.max(Math.floor((room - PANEL_CHROME_PX) / SUGGESTION_ROW_PX), 3);
}

/**
 * Trims the limits so every row fits in `rows` (the list never needs a scrollbar). With a query
 * one row is the "See all results" link; products give way first, down to one, then categories.
 */
export function fitSuggestionLimits(limits: SuggestionLimits, rows: number): SuggestionLimits {
  const room = Math.max(rows - 1, 0);
  const keepProducts = Math.min(limits.products, 1, room);
  const categories = Math.max(Math.min(limits.categories, room - keepProducts), 0);
  const products = Math.max(Math.min(limits.products, room - categories), 0);
  return { categories, products, recent: Math.max(Math.min(limits.recent, rows), 0) };
}
