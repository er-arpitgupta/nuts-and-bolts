import type { ProductReview } from "@/entities/product";
import type { CustomerReview, FitFeedback } from "./store";

/** Review lists of the product page: one shape for catalogue and customer reviews (pure). */

export interface ReviewEntry {
  id: string;
  /** Customer reviews were written in the Shop; catalogue reviews come with the product. */
  source: "catalog" | "customer";
  rating: number;
  title: string | null;
  body: string;
  name: string;
  date: string;
  verifiedPurchase: boolean;
  photos: string[];
  fit: FitFeedback | null;
  helpful: number;
  notHelpful: number;
  reply: CustomerReview["reply"];
}

/** Catalogue reviews and (published) customer reviews of a product as one list. */
export function reviewEntries(
  product: { id: number; reviews: readonly ProductReview[] },
  customerReviews: readonly CustomerReview[]
): ReviewEntry[] {
  return [
    ...customerReviews.map<ReviewEntry>((review) => ({
      id: review.id,
      source: "customer",
      rating: review.rating,
      title: review.title || null,
      body: review.body,
      name: review.name,
      date: review.createdAt,
      verifiedPurchase: review.verifiedPurchase,
      photos: review.photos,
      fit: review.fit,
      helpful: review.helpful,
      notHelpful: review.notHelpful,
      reply: review.reply,
    })),
    ...product.reviews.map<ReviewEntry>((review, index) => ({
      id: `catalog-${product.id}-${index}`,
      source: "catalog",
      rating: review.rating,
      title: null,
      body: review.comment,
      name: review.reviewerName,
      date: review.date,
      verifiedPurchase: false,
      photos: [],
      fit: null,
      helpful: 0,
      notHelpful: 0,
      reply: null,
    })),
  ];
}

export const REVIEW_SORTS = ["newest", "helpful", "highest", "lowest"] as const;
export type ReviewSort = (typeof REVIEW_SORTS)[number];

export interface ReviewFilter {
  /** Only reviews with this many stars (null = any). */
  stars: number | null;
  withPhotos: boolean;
}

export const filterReviews = (entries: readonly ReviewEntry[], filter: ReviewFilter) =>
  entries.filter(
    (entry) =>
      (filter.stars === null || entry.rating === filter.stars) &&
      (!filter.withPhotos || entry.photos.length > 0)
  );

const newest = (a: ReviewEntry, b: ReviewEntry) =>
  b.date.localeCompare(a.date) || a.id.localeCompare(b.id);

const SORTERS: Record<ReviewSort, (a: ReviewEntry, b: ReviewEntry) => number> = {
  newest,
  helpful: (a, b) => b.helpful - b.notHelpful - (a.helpful - a.notHelpful) || newest(a, b),
  highest: (a, b) => b.rating - a.rating || newest(a, b),
  lowest: (a, b) => a.rating - b.rating || newest(a, b),
};

export const sortReviews = (entries: readonly ReviewEntry[], sort: ReviewSort) =>
  [...entries].sort(SORTERS[sort]);

/**
 * How `count` ratings with an average of `average` are spread over 1–5 stars (index 0 = one star).
 * The catalogue only gives the average and the count, so the spread is modelled with the
 * J-shaped distribution typical of product ratings (p ∝ e^(βs), β chosen to match the average);
 * the counts are whole numbers that add up to `count`.
 */
export function ratingDistribution(average: number, count: number): number[] {
  const total = Math.max(Math.floor(count), 0);
  if (!total) return [0, 0, 0, 0, 0];
  const stars = [1, 2, 3, 4, 5];
  if (average <= 1) return [total, 0, 0, 0, 0];
  if (average >= 5) return [0, 0, 0, 0, total];
  const shares = (beta: number) => {
    const weights = stars.map((star) => Math.exp(beta * star));
    const sum = weights.reduce((acc, weight) => acc + weight, 0);
    return weights.map((weight) => weight / sum);
  };
  const meanOf = (beta: number) =>
    shares(beta).reduce((acc, share, index) => acc + share * stars[index]!, 0);
  let low = -12;
  let high = 12;
  for (let step = 0; step < 60; step++) {
    const middle = (low + high) / 2;
    if (meanOf(middle) < average) low = middle;
    else high = middle;
  }
  const exact = shares((low + high) / 2).map((share) => share * total);
  const counts = exact.map(Math.floor);
  // Largest remainders get the units lost to rounding down.
  const order = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || b.index - a.index);
  let missing = total - counts.reduce((acc, value) => acc + value, 0);
  for (const { index } of order) {
    if (missing <= 0) break;
    counts[index]! += 1;
    missing -= 1;
  }
  return counts;
}

/**
 * Ratings per star (index 0 = one star) of the catalogue's ratings plus the published customer
 * reviews, which are counted exactly.
 */
export function ratingHistogram(
  product: { rating: number; reviewCount: number },
  customerReviews: ReadonlyArray<Pick<CustomerReview, "rating">>
): number[] {
  const counts = ratingDistribution(product.rating, product.reviewCount);
  for (const review of customerReviews) {
    const star = Math.min(Math.max(Math.round(review.rating), 1), 5);
    counts[star - 1]! += 1;
  }
  return counts;
}

export interface FitSummary {
  small: number;
  true: number;
  large: number;
  total: number;
  /** The most common answer (null without answers; ties count as true to size). */
  verdict: FitFeedback | null;
}

/** How reviewers say an item fits (apparel and shoes). */
export function fitSummary(reviews: ReadonlyArray<Pick<CustomerReview, "fit">>): FitSummary {
  const summary: FitSummary = { small: 0, true: 0, large: 0, total: 0, verdict: null };
  for (const review of reviews) {
    if (!review.fit) continue;
    summary[review.fit] += 1;
    summary.total += 1;
  }
  if (summary.total) {
    const top = Math.max(summary.small, summary.true, summary.large);
    summary.verdict =
      summary.true === top || summary.small === summary.large
        ? "true"
        : summary.small > summary.large
          ? "small"
          : "large";
  }
  return summary;
}

/** A customer's reviews, newest first. */
export const reviewsByCustomer = (reviews: readonly CustomerReview[], customerId: string) =>
  reviews
    .filter((review) => review.customerId === customerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
