import { useShallow } from "zustand/react/shallow";
import { createId } from "@nb/platform/lib/id";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import {
  applyEntry,
  expiryFrom,
  generateGiftCardCode,
  normalizeGiftCardCode,
  paidForOrder,
  type GiftCard,
  type GiftCardDesign,
} from "./gift-card";

interface GiftCardState {
  cards: GiftCard[];
  replaceAll(cards: GiftCard[]): void;
  add(card: GiftCard): void;
  update(id: string, updater: (card: GiftCard) => GiftCard): void;
}

/** Issued gift cards and store credit (a stand-in for the gift card service). */
export const useGiftCardStore = createPersistedStore<GiftCardState>(
  { name: "gift-cards", partialize: ({ cards }) => ({ cards }) },
  (set) => ({
    cards: [],
    replaceAll: (cards) => set({ cards }),
    add: (card) => set((state) => ({ cards: [card, ...state.cards] })),
    update: (id, updater) =>
      set((state) => ({
        cards: state.cards.map((card) => (card.id === id ? updater(card) : card)),
      })),
  })
);

const cards = () => useGiftCardStore.getState();

export const findGiftCard = (code: string) => {
  const normalized = normalizeGiftCardCode(code);
  return cards().cards.find((card) => card.code === normalized) ?? null;
};

interface IssueInput {
  amount: number;
  design?: GiftCardDesign;
  recipientName?: string;
  recipientEmail?: string;
  message?: string;
  senderName?: string;
  purchaserId?: string | null;
  ownerId?: string | null;
  source?: GiftCard["source"];
  returnNumber?: string | null;
  deliverOn?: string;
  code?: string;
}

/** Gift card operations: issue, redeem at checkout, refund a cancelled order. */
export const giftCardActions = {
  issue(input: IssueInput, now: Date = new Date()): GiftCard {
    const card: GiftCard = {
      id: createId("gc"),
      code: input.code
        ? normalizeGiftCardCode(input.code)
        : generateGiftCardCode(cards().cards.map((existing) => existing.code)),
      initialBalance: input.amount,
      balance: input.amount,
      currency: "USD",
      recipientName: input.recipientName ?? "",
      recipientEmail: input.recipientEmail?.trim().toLowerCase() ?? "",
      message: input.message ?? "",
      design: input.design ?? "classic",
      senderName: input.senderName ?? "",
      purchaserId: input.purchaserId ?? null,
      ownerId: input.ownerId ?? null,
      source: input.source ?? "purchase",
      returnNumber: input.returnNumber ?? null,
      deliverOn: input.deliverOn ?? now.toISOString().slice(0, 10),
      createdAt: now.toISOString(),
      expiresAt: expiryFrom(now).toISOString(),
      ledger: [{ kind: "issue", amount: input.amount, orderNumber: null, at: now.toISOString() }],
    };
    cards().add(card);
    return card;
  },
  /** Takes `amount` off a card for an order; false when the code is unknown. */
  redeem(code: string, amount: number, orderNumber: string, now: Date = new Date()): boolean {
    const card = findGiftCard(code);
    if (!card || amount <= 0) return false;
    cards().update(card.id, (current) =>
      applyEntry(current, { kind: "redeem", amount, orderNumber, at: now.toISOString() })
    );
    return true;
  },
  /** Puts back everything an order paid with gift cards (cancellation). Returns the amount. */
  refundOrder(orderNumber: string, now: Date = new Date()): number {
    let total = 0;
    for (const card of cards().cards) {
      const paid = paidForOrder(card, orderNumber);
      if (paid <= 0) continue;
      total += paid;
      cards().update(card.id, (current) =>
        applyEntry(current, { kind: "refund", amount: paid, orderNumber, at: now.toISOString() })
      );
    }
    return Math.round(total * 100) / 100;
  },
  /** Store credit for a refunded return (once per return). */
  issueStoreCredit(
    {
      customerId,
      amount,
      returnNumber,
      name,
    }: {
      customerId: string;
      amount: number;
      returnNumber: string;
      name: string;
    },
    now: Date = new Date()
  ): GiftCard {
    const existing = cards().cards.find((card) => card.returnNumber === returnNumber);
    if (existing) return existing;
    return giftCardActions.issue(
      {
        amount,
        source: "store_credit",
        ownerId: customerId,
        recipientName: name,
        returnNumber,
        design: "classic",
      },
      now
    );
  },
};

/** Cards the customer bought, received or got as store credit (reactive). */
export const useCustomerGiftCards = (customerId: string | null | undefined, email = "") =>
  useGiftCardStore(
    useShallow((state) =>
      customerId
        ? state.cards.filter(
            (card) =>
              card.purchaserId === customerId ||
              card.ownerId === customerId ||
              (email !== "" && card.recipientEmail === email.toLowerCase())
          )
        : []
    )
  );
