import { giftCardActions, useGiftCardStore } from "@/entities/gift-card";
import { REFERRAL_BONUS, WELCOME_BONUS, ledgerEntry, useLoyaltyStore } from "@/entities/loyalty";
import { useOrdersStore } from "@/entities/order";
import { usePaymentMethodStore } from "@/entities/payment-method";
import { newSubscription, useSubscriptionStore } from "@/entities/subscription";
import type { SeedContext } from "./seed";
import { DEMO_GIFT_CARD } from "./seed-checkout";

const DAY = 86_400_000;

/** See `seedCheckout` (this part is loaded on demand). */
export function seedCheckoutData({ now, customers }: SeedContext): void {
  const { emma, liam, sofia } = customers;
  const at = (value: string | number) => new Date(value);

  // Rewards: 200 welcome + 165 + 720 + 44 + 41 from orders + 250 for referring Liam = 1,420
  // lifetime points (Silver, 80 points from Gold).
  const orders = useOrdersStore.getState().orders.filter((order) => order.customerId === emma.id);
  useLoyaltyStore
    .getState()
    .replaceAll([
      ledgerEntry(emma.id, "welcome", WELCOME_BONUS, {}, at(emma.createdAt)),
      ...orders
        .filter((order) => order.pointsEarned > 0)
        .map((order) =>
          ledgerEntry(
            emma.id,
            "earn",
            order.pointsEarned,
            { orderNumber: order.number },
            at(order.createdAt)
          )
        ),
      ledgerEntry(
        emma.id,
        "referral",
        REFERRAL_BONUS,
        { note: liam.name, referralId: liam.id },
        at(now.getTime() - 0.1 * DAY)
      ),
      ledgerEntry(liam.id, "welcome", WELCOME_BONUS, {}, at(liam.createdAt)),
      ledgerEntry(sofia.id, "welcome", WELCOME_BONUS, {}, at(sofia.createdAt)),
    ]);

  usePaymentMethodStore.getState().replaceAll([
    {
      id: "pm_seed_visa",
      customerId: emma.id,
      brand: "visa",
      last4: "4242",
      expMonth: 4,
      expYear: now.getFullYear() + 3,
      holder: emma.name,
      isDefault: true,
      createdAt: new Date(now.getTime() - 300 * DAY).toISOString(),
    },
    {
      id: "pm_seed_mastercard",
      customerId: emma.id,
      brand: "mastercard",
      last4: "4444",
      expMonth: 8,
      expYear: now.getFullYear() + 2,
      holder: emma.name,
      isDefault: false,
      createdAt: new Date(now.getTime() - 120 * DAY).toISOString(),
    },
  ]);

  useGiftCardStore.getState().replaceAll([]);
  giftCardActions.issue(
    {
      amount: 50,
      code: DEMO_GIFT_CARD,
      design: "celebrate",
      recipientName: "Demo shopper",
      senderName: "Nuts & Bolts Shop",
      message: "Enjoy $50 on us. Use this code at checkout.",
      source: "promotion",
    },
    new Date(now.getTime() - 30 * DAY)
  );

  const origin = orders.find((order) => order.number === "ORD-SEED-1004");
  const line = origin?.lines.find((candidate) => candidate.subscription);
  useSubscriptionStore.getState().replaceAll(
    origin && line
      ? [
          {
            ...newSubscription(
              {
                customerId: emma.id,
                productId: line.productId,
                variantId: line.variantId,
                title: line.title,
                variantLabel: line.variantLabel,
                thumbnail: line.thumbnail,
                category: line.category,
                quantity: line.quantity,
                interval: "1m",
                unitPrice: line.unitPrice,
                originOrderNumber: origin.number,
              },
              new Date(origin.createdAt)
            ),
            id: "sub_seed_bodywash",
          },
        ]
      : []
  );
}
