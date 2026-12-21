import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { combinedRating, publishedReviews, useReviewStore } from "@/entities/review/model/store";
import {
  parseWishlistShareId,
  useIsWishlisted,
  useWishlistCount,
  useWishlistStore,
  wishlistShareId,
} from "@/entities/wishlist/model/store";
import { hasConsent, useConsentStore } from "@/entities/consent/model/store";
import {
  MAX_EVENTS,
  track,
  useAnalyticsStore,
  useExperiment,
  variantFor,
} from "@/entities/analytics/model/analytics";
import { NOTIFICATION_TYPES, notify } from "@/entities/notification/model/types";
import { useNotificationStore } from "@nb/commerce/notification";

describe("wishlist", () => {
  it("toggles products, ignores duplicates and shares ids", () => {
    const store = useWishlistStore.getState();
    expect(store.toggle({ productId: 1, variantId: null, priceAtAdd: 9.99 })).toBe(true);
    store.add({ productId: 1, variantId: null, priceAtAdd: 9.99 });
    store.add({ productId: 2, variantId: null, priceAtAdd: 5 });
    const { result } = renderHook(() => ({ saved: useIsWishlisted(1), count: useWishlistCount() }));
    expect(result.current).toEqual({ saved: true, count: 2 });
    expect(wishlistShareId(useWishlistStore.getState().items)).toBe("2-1");
    expect(parseWishlistShareId("2-1-1-x-0")).toEqual([2, 1]);
    expect(
      useWishlistStore.getState().toggle({ productId: 1, variantId: null, priceAtAdd: 9.99 })
    ).toBe(false);
    useWishlistStore.getState().clear();
    expect(useWishlistStore.getState().items).toEqual([]);
  });
});

describe("reviews and questions", () => {
  it("moderates reviews and keeps helpful votes to one per device", () => {
    const store = useReviewStore.getState();
    const review = store.addReview({
      productId: 1,
      customerId: null,
      name: "Ana",
      rating: 4,
      title: "Good",
      body: "Nice",
      fit: null,
      photos: [],
      verifiedPurchase: false,
    });
    expect(review.status).toBe("pending");
    expect(publishedReviews(useReviewStore.getState().reviews, 1)).toEqual([]);
    useReviewStore.getState().moderateReview(review.id, "published", "Thank you!");
    useReviewStore.getState().moderateReview(review.id, "published");
    useReviewStore.getState().vote(review.id, "up");
    useReviewStore.getState().vote(review.id, "up");
    useReviewStore.getState().vote(review.id, "down");
    const saved = publishedReviews(useReviewStore.getState().reviews, 1)[0]!;
    expect(saved.reply?.text).toBe("Thank you!");
    expect([saved.helpful, saved.notHelpful]).toEqual([0, 1]);
    expect(useReviewStore.getState().votes[review.id]).toBe("down");
  });

  it("publishes a question when the store answers it", () => {
    const question = useReviewStore
      .getState()
      .askQuestion({ productId: 1, customerId: null, name: "Ana", text: "Vegan?" });
    useReviewStore
      .getState()
      .answerQuestion(question.id, { text: "Maybe", by: "customer", name: "Bo" });
    expect(useReviewStore.getState().questions[0]!.status).toBe("pending");
    useReviewStore
      .getState()
      .answerQuestion(question.id, { text: "Yes", by: "store", name: "Shop" });
    expect(useReviewStore.getState().questions[0]!.status).toBe("published");
    expect(useReviewStore.getState().questions[0]!.answers).toHaveLength(2);
    useReviewStore.getState().moderateQuestion(question.id, "rejected");
    expect(useReviewStore.getState().questions[0]!.status).toBe("rejected");
    useReviewStore.getState().replaceAll({ reviews: [], questions: [] });
    expect(useReviewStore.getState().questions).toEqual([]);
  });

  it("combines catalogue and customer ratings", () => {
    expect(combinedRating({ rating: 4, reviewCount: 3 }, [{ rating: 2 }])).toEqual({
      rating: 3.5,
      count: 4,
    });
    expect(combinedRating({ rating: 0, reviewCount: 0 }, [])).toEqual({ rating: 0, count: 0 });
  });
});

describe("consent and analytics", () => {
  it("records events only with analytics consent and keeps the newest", () => {
    expect(track("page_view")).toBe(false);
    useConsentStore.getState().acceptAll();
    expect(hasConsent("analytics")).toBe(true);
    expect(track("view_item", { productId: 1 })).toBe(true);
    for (let index = 0; index < MAX_EVENTS + 5; index += 1) track("page_view", { index });
    const events = useAnalyticsStore.getState().events;
    expect(events).toHaveLength(MAX_EVENTS);
    expect(events.at(-1)?.props.index).toBe(MAX_EVENTS + 4);
    useAnalyticsStore.getState().clear();
    useConsentStore.getState().save({ analytics: false, marketing: true, personalization: false });
    expect(hasConsent("marketing")).toBe(true);
    useConsentStore.getState().rejectAll();
    expect(hasConsent("marketing")).toBe(false);
    useConsentStore.getState().reset();
    expect(useConsentStore.getState().decidedAt).toBeNull();
  });

  it("assigns stable experiment variants and records the exposure once", () => {
    expect(variantFor("home-hero", "visitor-1")).toBe(variantFor("home-hero", "visitor-1"));
    const variants = new Set(
      Array.from({ length: 40 }, (_, index) => variantFor("cart-upsell", `v${index}`))
    );
    expect(variants).toEqual(new Set(["off", "on"]));
    const { result, rerender } = renderHook(() => useExperiment("pdp-buy-box"));
    rerender();
    expect(useAnalyticsStore.getState().exposures["pdp-buy-box"]).toBe(result.current);
  });
});

describe("notifications", () => {
  it("sends typed Shop notifications", () => {
    expect(NOTIFICATION_TYPES).toContain("back_in_stock");
    notify(["cus_1"], "order_shipped", { number: "ORD-1" }, "/account/orders/ORD-1");
    expect(useNotificationStore.getState().notifications[0]).toMatchObject({
      userId: "cus_1",
      type: "order_shipped",
      link: "/account/orders/ORD-1",
    });
  });
});
