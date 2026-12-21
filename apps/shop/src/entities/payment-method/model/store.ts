import { useShallow } from "zustand/react/shallow";
import { createId } from "@nb/platform/lib/id";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import { isExpired, type CardBrand } from "./card";

/** A saved card: brand, last four digits, expiry and holder only (never the number or CVC). */
export interface SavedCard {
  id: string;
  customerId: string;
  brand: CardBrand;
  last4: string;
  expMonth: number;
  expYear: number;
  holder: string;
  isDefault: boolean;
  createdAt: string;
}

export type SavedCardInput = Omit<SavedCard, "id" | "isDefault" | "createdAt">;

interface PaymentMethodState {
  cards: SavedCard[];
  replaceAll(cards: SavedCard[]): void;
  /** Saves a card (an identical card is updated); the first card becomes the default. */
  save(input: SavedCardInput, makeDefault?: boolean): SavedCard;
  remove(id: string): void;
  setDefault(id: string): void;
  removeCustomer(customerId: string): void;
}

/** Saved payment cards of every customer (a stand-in for a payment provider's vault). */
export const usePaymentMethodStore = createPersistedStore<PaymentMethodState>(
  { name: "payment-methods", partialize: ({ cards }) => ({ cards }) },
  (set, get) => ({
    cards: [],
    replaceAll: (cards) => set({ cards }),
    save: (input, makeDefault = false) => {
      const own = get().cards.filter((card) => card.customerId === input.customerId);
      const existing = own.find(
        (card) =>
          card.brand === input.brand &&
          card.last4 === input.last4 &&
          card.expMonth === input.expMonth &&
          card.expYear === input.expYear
      );
      const isDefault = makeDefault || own.length === 0 || Boolean(existing?.isDefault);
      const saved: SavedCard = existing
        ? { ...existing, holder: input.holder, isDefault }
        : {
            ...input,
            id: createId("pm"),
            isDefault,
            createdAt: new Date().toISOString(),
          };
      set((state) => ({
        cards: [
          ...state.cards
            .filter((card) => card.id !== saved.id)
            .map((card) =>
              isDefault && card.customerId === input.customerId
                ? { ...card, isDefault: false }
                : card
            ),
          saved,
        ],
      }));
      return saved;
    },
    remove: (id) =>
      set((state) => {
        const removed = state.cards.find((card) => card.id === id);
        const rest = state.cards.filter((card) => card.id !== id);
        if (!removed?.isDefault) return { cards: rest };
        // The newest remaining card of the customer becomes the default.
        const next = rest
          .filter((card) => card.customerId === removed.customerId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
        return {
          cards: rest.map((card) => (card.id === next?.id ? { ...card, isDefault: true } : card)),
        };
      }),
    setDefault: (id) =>
      set((state) => {
        const target = state.cards.find((card) => card.id === id);
        if (!target) return state;
        return {
          cards: state.cards.map((card) =>
            card.customerId === target.customerId ? { ...card, isDefault: card.id === id } : card
          ),
        };
      }),
    removeCustomer: (customerId) =>
      set((state) => ({ cards: state.cards.filter((card) => card.customerId !== customerId) })),
  })
);

/** Default first, then newest. */
export const sortCards = (cards: readonly SavedCard[]) =>
  [...cards].sort(
    (a, b) => Number(b.isDefault) - Number(a.isDefault) || b.createdAt.localeCompare(a.createdAt)
  );

/** The customer's saved cards, default first (reactive). */
export function useCustomerCards(customerId: string | null | undefined): SavedCard[] {
  const cards = usePaymentMethodStore(
    useShallow((state) =>
      customerId ? state.cards.filter((card) => card.customerId === customerId) : []
    )
  );
  return sortCards(cards);
}

export const isCardUsable = (
  card: Pick<SavedCard, "expMonth" | "expYear">,
  now: Date = new Date()
) => !isExpired(card.expMonth, card.expYear, now);
