import { normalizeText, tokenize } from "@nb/commerce/product";
import { searchProducts, type RetailProduct } from "@/entities/product";

/** Help for searches that find nothing: "did you mean" and popular searches (pure). */

/** Edit distance (insertions, deletions, substitutions), giving up above `max`. */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const value = Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + cost);
      current.push(value);
      rowMin = Math.min(rowMin, value);
    }
    if (rowMin > max) return max + 1;
    previous = current;
  }
  return previous[b.length]!;
}

const vocabularyCache = new WeakMap<readonly RetailProduct[], Map<string, number>>();

/** Words of the catalogue (titles, brands, categories and tags) and how many products use each. */
export function vocabulary(products: readonly RetailProduct[]): Map<string, number> {
  let words = vocabularyCache.get(products);
  if (words) return words;
  words = new Map();
  for (const product of products) {
    const text = normalizeText(
      `${product.title} ${product.brand ?? ""} ${product.category.replace(/-/g, " ")} ${product.tags.join(" ")}`
    );
    for (const word of new Set(text.split(/[^a-z0-9]+/).filter((item) => item.length >= 3)))
      words.set(word, (words.get(word) ?? 0) + 1);
  }
  vocabularyCache.set(products, words);
  return words;
}

/**
 * A spelling correction for a search that finds nothing: every word that matches no product is
 * replaced by the closest catalogue word (at most two edits, the most used one on ties). Only
 * returned when the corrected search finds products.
 */
export function didYouMean(products: readonly RetailProduct[], query: string): string | null {
  const terms = tokenize(query);
  if (!terms.length || searchProducts(products, query).length) return null;
  const words = vocabulary(products);
  let changed = false;
  const corrected = terms.map((term) => {
    if (term.length < 3 || searchProducts(products, term).length) return term;
    let best: { word: string; distance: number; uses: number } | null = null;
    for (const [word, uses] of words) {
      const distance = editDistance(term, word);
      if (distance > 2) continue;
      if (
        !best ||
        distance < best.distance ||
        (distance === best.distance && uses > best.uses) ||
        (distance === best.distance && uses === best.uses && word < best.word)
      )
        best = { word, distance, uses };
    }
    if (!best) return term;
    changed = true;
    return best.word;
  });
  if (!changed) return null;
  const suggestion = corrected.join(" ");
  return searchProducts(products, suggestion).length ? suggestion : null;
}

/** Searches shoppers often make; only those that find products are suggested. */
const POPULAR_SEARCHES = [
  "iphone",
  "perfume",
  "sneakers",
  "watch",
  "sunglasses",
  "dress",
  "laptop",
  "lipstick",
  "sofa",
  "handbag",
] as const;

export const popularSearches = (products: readonly RetailProduct[], limit = 6) =>
  POPULAR_SEARCHES.filter((term) => searchProducts(products, term).length > 0).slice(0, limit);
