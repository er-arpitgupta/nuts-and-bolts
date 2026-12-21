import { useNotificationStore } from "@nb/commerce/notification";
import { notify } from "@/entities/notification";
import { useReviewStore, type CustomerReview, type ProductQuestion } from "@/entities/review";
import type { SeedContext } from "./seed";

const DAY = 86_400_000;

/** Customer reviews (one waiting for moderation), questions & answers and a few notifications. */
export function seedContent({ now, customers }: SeedContext): void {
  const at = (daysAgo: number) => new Date(now.getTime() - daysAgo * DAY).toISOString();
  const { emma, liam, sofia } = customers;
  const review = (
    fields: Omit<CustomerReview, "helpful" | "notHelpful" | "reply" | "photos" | "fit"> &
      Partial<CustomerReview>
  ): CustomerReview => ({
    helpful: 0,
    notHelpful: 0,
    reply: null,
    photos: [],
    fit: null,
    ...fields,
  });
  const reviews: CustomerReview[] = [
    review({
      id: "rev_seed_1",
      productId: 100,
      customerId: emma.id,
      name: "Emma W.",
      rating: 5,
      title: "Tiny, light and the sound is great",
      body: "Pairing took seconds and the battery easily lasts my commute both ways. The case fits in the smallest pocket.",
      verifiedPurchase: true,
      createdAt: at(12),
      status: "published",
      helpful: 14,
      notHelpful: 1,
      reply: { text: "Thanks for the lovely review, Emma!", at: at(11) },
    }),
    review({
      id: "rev_seed_2",
      productId: 85,
      customerId: emma.id,
      name: "Emma W.",
      rating: 4,
      title: "Soft fabric, runs a little large",
      body: "Great quality flannel. I'd size down if you're between sizes.",
      fit: "large",
      verifiedPurchase: true,
      createdAt: at(14),
      status: "published",
      helpful: 9,
    }),
    review({
      id: "rev_seed_3",
      productId: 124,
      customerId: sofia.id,
      name: "Sofia G.",
      rating: 5,
      title: "Still a brilliant phone",
      body: "Arrived the next day, perfectly packed. The screen is gorgeous and Face ID is quick.",
      verifiedPurchase: true,
      createdAt: at(30),
      status: "published",
      helpful: 22,
      notHelpful: 2,
    }),
    review({
      id: "rev_seed_4",
      productId: 2,
      customerId: liam.id,
      name: "Liam C.",
      rating: 3,
      title: "Nice colours, mirror is small",
      body: "Pigments are good for the price, but the mirror is too small to be really useful.",
      verifiedPurchase: false,
      createdAt: at(2),
      status: "pending",
    }),
  ];
  const questions: ProductQuestion[] = [
    {
      id: "qna_seed_1",
      productId: 100,
      customerId: liam.id,
      name: "Liam C.",
      text: "Do these work with Android phones?",
      createdAt: at(9),
      status: "published",
      answers: [
        {
          id: "ans_seed_1",
          text: "Yes. They pair over Bluetooth with any phone; some features such as automatic switching need an Apple device.",
          by: "store",
          name: "Nuts & Bolts Shop",
          createdAt: at(8),
        },
      ],
    },
    {
      id: "qna_seed_2",
      productId: 90,
      customerId: sofia.id,
      name: "Sofia G.",
      text: "Are these true to size?",
      createdAt: at(1),
      status: "pending",
      answers: [],
    },
  ];
  useReviewStore.getState().replaceAll({ reviews, questions });

  useNotificationStore.setState({ notifications: [] });
  notify([emma.id], "welcome", {}, "/account", new Date(now.getTime() - 60 * DAY));
  notify(
    [emma.id],
    "order_delivered",
    { number: "ORD-SEED-1002" },
    "/account/orders/ORD-SEED-1002",
    new Date(now.getTime() - 17 * DAY)
  );
  notify(
    [emma.id],
    "order_shipped",
    { number: "ORD-SEED-1003" },
    "/account/orders/ORD-SEED-1003",
    new Date(now.getTime() - 2 * DAY)
  );
  notify(
    [emma.id],
    "return_requested",
    { number: "RMA-SEED-2002" },
    "/account/returns",
    new Date(now.getTime() - DAY)
  );
  notify(
    [emma.id],
    "order_ready_for_pickup",
    { number: "ORD-SEED-1005", store: "Anchorage" },
    "/account/orders/ORD-SEED-1005",
    new Date(now.getTime() - 0.05 * DAY)
  );
}
