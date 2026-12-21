import { describe, expect, it } from "vitest";
import { removeReview } from "./actions";
import {
  filterReviews,
  fitSummary,
  ratingDistribution,
  ratingHistogram,
  reviewEntries,
  reviewsByCustomer,
  sortReviews,
  type ReviewEntry,
} from "./listing";
import { useReviewStore, type CustomerReview } from "./store";

const review = (patch: Partial<CustomerReview>): CustomerReview => ({
  id: "rev",
  productId: 1,
  customerId: "cus_1",
  name: "Ana",
  rating: 4,
  title: "Nice",
  body: "Good product",
  fit: null,
  photos: [],
  verifiedPurchase: false,
  createdAt: "2026-12-01T00:00:00.000Z",
  status: "published",
  helpful: 0,
  notHelpful: 0,
  reply: null,
  ...patch,
});

const product = {
  id: 1,
  reviews: [
    { rating: 5, comment: "Great!", date: "2026-10-01T00:00:00.000Z", reviewerName: "Bo" },
    { rating: 2, comment: "Meh", date: "2026-11-01T00:00:00.000Z", reviewerName: "Cy" },
  ],
};

describe("review lists", () => {
  const entries = reviewEntries(product, [
    review({ id: "a", rating: 3, photos: ["data:image/jpeg;base64,x"], helpful: 4 }),
    review({
      id: "b",
      rating: 5,
      createdAt: "2026-12-05T00:00:00.000Z",
      helpful: 1,
      notHelpful: 3,
    }),
  ]);

  it("merges customer and catalogue reviews into one shape", () => {
    expect(entries).toHaveLength(4);
    expect(entries[0]).toMatchObject({ id: "a", source: "customer", title: "Nice", rating: 3 });
    expect(entries.at(-1)).toMatchObject({
      id: "catalog-1-1",
      source: "catalog",
      title: null,
      body: "Meh",
      name: "Cy",
      verifiedPurchase: false,
    });
  });

  it("filters by stars and photos", () => {
    expect(
      filterReviews(entries, { stars: 5, withPhotos: false }).map((entry) => entry.id)
    ).toEqual(["b", "catalog-1-0"]);
    expect(
      filterReviews(entries, { stars: null, withPhotos: true }).map((entry) => entry.id)
    ).toEqual(["a"]);
  });

  it("sorts by date, helpfulness and rating", () => {
    const ids = (list: ReviewEntry[]) => list.map((entry) => entry.id);
    expect(ids(sortReviews(entries, "newest"))).toEqual(["b", "a", "catalog-1-1", "catalog-1-0"]);
    expect(ids(sortReviews(entries, "helpful"))[0]).toBe("a");
    expect(ids(sortReviews(entries, "helpful")).at(-1)).toBe("b");
    expect(ids(sortReviews(entries, "highest"))).toEqual(["b", "catalog-1-0", "a", "catalog-1-1"]);
    expect(ids(sortReviews(entries, "lowest"))[0]).toBe("catalog-1-1");
  });
});

describe("rating histogram", () => {
  const mean = (counts: number[]) =>
    counts.reduce((sum, count, index) => sum + count * (index + 1), 0) /
    counts.reduce((sum, count) => sum + count, 0);

  it("spreads ratings over the stars to match the average and the count", () => {
    for (const [average, count] of [
      [4.2, 120],
      [3.1, 57],
      [4.8, 9],
      [2.4, 33],
    ] as const) {
      const counts = ratingDistribution(average, count);
      expect(counts.reduce((sum, value) => sum + value, 0)).toBe(count);
      expect(Math.abs(mean(counts) - average)).toBeLessThan(0.25);
      expect(counts.every((value) => value >= 0 && Number.isInteger(value))).toBe(true);
    }
    expect(ratingDistribution(4, 0)).toEqual([0, 0, 0, 0, 0]);
    expect(ratingDistribution(5, 3)).toEqual([0, 0, 0, 0, 3]);
    expect(ratingDistribution(1, 2)).toEqual([2, 0, 0, 0, 0]);
  });

  it("adds customer reviews exactly", () => {
    const counts = ratingHistogram({ rating: 0, reviewCount: 0 }, [
      { rating: 5 },
      { rating: 4.6 },
      { rating: 0 },
    ]);
    expect(counts).toEqual([1, 0, 0, 0, 2]);
  });
});

describe("fit and my reviews", () => {
  it("summarises how items fit", () => {
    expect(fitSummary([]).verdict).toBeNull();
    expect(
      fitSummary([{ fit: "large" }, { fit: "large" }, { fit: "true" }, { fit: null }])
    ).toEqual({ small: 0, true: 1, large: 2, total: 3, verdict: "large" });
    expect(fitSummary([{ fit: "small" }, { fit: "small" }]).verdict).toBe("small");
    expect(fitSummary([{ fit: "small" }, { fit: "large" }]).verdict).toBe("true");
    expect(fitSummary([{ fit: "true" }, { fit: "large" }]).verdict).toBe("true");
  });

  it("lists a customer's reviews newest first and deletes one with its vote", () => {
    const old = review({ id: "old", createdAt: "2026-01-01T00:00:00.000Z" });
    const recent = review({ id: "new", createdAt: "2026-06-01T00:00:00.000Z" });
    const other = review({ id: "other", customerId: "cus_2" });
    expect(reviewsByCustomer([old, other, recent], "cus_1").map((item) => item.id)).toEqual([
      "new",
      "old",
    ]);
    useReviewStore.getState().replaceAll({ reviews: [old, recent], questions: [] });
    useReviewStore.getState().vote("old", "up");
    removeReview("old");
    expect(useReviewStore.getState().reviews.map((item) => item.id)).toEqual(["new"]);
    expect(useReviewStore.getState().votes).toEqual({});
  });
});
