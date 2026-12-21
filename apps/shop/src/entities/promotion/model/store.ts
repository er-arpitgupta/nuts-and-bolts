import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import { createId } from "@nb/platform/lib/id";
import { normalizeCode } from "./engine";
import type { Promotion } from "./types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export type PromotionInput = Omit<Promotion, "id" | "uses">;

/** Demo promotions; flash-sale windows are relative to `now` so they are live in the demo. */
export function demoPromotions(now: number): Promotion[] {
  const base = {
    categories: [] as string[],
    productIds: [] as number[],
    minSubtotal: 0,
    startsAt: null,
    endsAt: null,
    flash: false,
    affiliate: null,
    giftProductId: null,
    firstOrderOnly: false,
    maxUses: null,
    uses: 0,
    active: true,
  };
  const iso = (offset: number) => new Date(now + offset).toISOString();
  return [
    {
      ...base,
      id: "free-shipping",
      code: null,
      kind: "free_shipping",
      value: 0,
      minSubtotal: 75,
      name: "Free delivery over $75",
    },
    {
      ...base,
      id: "welcome10",
      code: "WELCOME10",
      kind: "percent",
      value: 10,
      firstOrderOnly: true,
      name: "Welcome 10% (first order)",
    },
    {
      ...base,
      id: "save20",
      code: "SAVE20",
      kind: "amount",
      value: 20,
      minSubtotal: 150,
      name: "$20 off $150+",
    },
    {
      ...base,
      id: "freeship",
      code: "FREESHIP",
      kind: "free_shipping",
      value: 0,
      name: "Free delivery code",
    },
    {
      ...base,
      id: "beauty15",
      code: "BEAUTY15",
      kind: "percent",
      value: 15,
      categories: ["beauty", "skin-care", "fragrances"],
      name: "15% off beauty",
    },
    {
      ...base,
      id: "bogo-accessories",
      code: "PAIRUP",
      kind: "bogo",
      value: 50,
      categories: ["mobile-accessories", "sunglasses"],
      name: "Buy one, get one 50% off accessories",
    },
    {
      ...base,
      id: "gift-250",
      code: null,
      kind: "gift",
      value: 0,
      minSubtotal: 250,
      giftProductId: 118,
      name: "Free gift over $250",
    },
    {
      ...base,
      id: "emma15",
      code: "EMMA15",
      kind: "percent",
      value: 15,
      affiliate: "Emma's Picks",
      maxUses: 500,
      uses: 137,
      name: "Affiliate: Emma's Picks",
    },
    {
      ...base,
      id: "techtalk",
      code: "TECHTALK",
      kind: "percent",
      value: 12,
      categories: ["laptops", "smartphones", "tablets"],
      affiliate: "TechTalk Weekly",
      name: "Affiliate: TechTalk Weekly",
    },
    {
      ...base,
      id: "flash-phones",
      code: null,
      kind: "percent",
      value: 20,
      flash: true,
      categories: ["smartphones"],
      startsAt: iso(-2 * HOUR),
      endsAt: iso(22 * HOUR),
      name: "Flash sale: phones 20% off",
    },
    {
      ...base,
      id: "flash-watches",
      code: null,
      kind: "percent",
      value: 25,
      flash: true,
      categories: ["mens-watches", "womens-watches"],
      startsAt: iso(-HOUR),
      endsAt: iso(5 * HOUR),
      name: "Flash sale: watches 25% off",
    },
    {
      ...base,
      id: "flash-weekend",
      code: null,
      kind: "percent",
      value: 15,
      flash: true,
      categories: ["home-decoration", "furniture"],
      startsAt: iso(DAY),
      endsAt: iso(3 * DAY),
      name: "Weekend home sale (upcoming)",
    },
  ];
}

/** Moves ended demo flash sales forward by whole days, so the demo always has live deals. */
export function rollFlashSales(promotions: readonly Promotion[], now: number): Promotion[] {
  return promotions.map((promotion) => {
    if (!promotion.flash || !promotion.id.startsWith("flash-") || !promotion.endsAt)
      return promotion;
    const ends = Date.parse(promotion.endsAt);
    if (ends > now) return promotion;
    const days = Math.ceil((now - ends) / DAY) + 1;
    const shift = (iso: string | null) =>
      iso ? new Date(Date.parse(iso) + days * DAY).toISOString() : iso;
    return { ...promotion, startsAt: shift(promotion.startsAt), endsAt: shift(promotion.endsAt) };
  });
}

interface PromotionState {
  promotions: Promotion[];
  replaceAll(promotions: Promotion[]): void;
  create(input: PromotionInput): Promotion;
  update(id: string, input: Partial<PromotionInput>): void;
  remove(id: string): void;
  /** Counts a use of each promotion (when an order is placed). */
  recordUse(ids: readonly string[]): void;
}

/** The Shop's promotions (managed in the back office, applied in the cart and on product prices). */
export const usePromotionsStore = createPersistedStore<PromotionState>(
  { name: "promotions", partialize: ({ promotions }) => ({ promotions }) },
  (set) => ({
    promotions: [],
    replaceAll: (promotions) => set({ promotions }),
    create: (input) => {
      const promotion: Promotion = {
        ...input,
        code: input.code ? normalizeCode(input.code) : null,
        id: createId("promo"),
        uses: 0,
      };
      set((state) => ({ promotions: [promotion, ...state.promotions] }));
      return promotion;
    },
    update: (id, input) =>
      set((state) => ({
        promotions: state.promotions.map((promotion) =>
          promotion.id === id
            ? {
                ...promotion,
                ...input,
                code:
                  input.code === undefined
                    ? promotion.code
                    : input.code
                      ? normalizeCode(input.code)
                      : null,
              }
            : promotion
        ),
      })),
    remove: (id) =>
      set((state) => ({ promotions: state.promotions.filter((promotion) => promotion.id !== id) })),
    recordUse: (ids) =>
      set((state) => ({
        promotions: state.promotions.map((promotion) =>
          ids.includes(promotion.id) ? { ...promotion, uses: promotion.uses + 1 } : promotion
        ),
      })),
  })
);

/** Every promotion (reactive). */
export const usePromotions = () => usePromotionsStore((state) => state.promotions);
