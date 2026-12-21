import { useNotificationStore } from "@nb/commerce/notification";
import { useConsentStore } from "@/entities/consent";
import { logout, useCustomersStore, type Customer } from "@/entities/customer";
import { useGiftCardStore } from "@/entities/gift-card";
import { summarize, useLoyaltyStore } from "@/entities/loyalty";
import { useOrdersStore } from "@/entities/order";
import { usePaymentMethodStore } from "@/entities/payment-method";
import { useReviewStore } from "@/entities/review";
import { useSubscriptionStore } from "@/entities/subscription";
import { useWishlistStore } from "@/entities/wishlist";

/** Everything the Shop keeps about a customer, for "download my data" (GDPR art. 15 and 20). */
export function exportCustomerData(customer: Customer, now: Date = new Date()) {
  const { passwordHash: _secret, ...profile } = customer;
  const orders = useOrdersStore.getState();
  const reviews = useReviewStore.getState();
  const loyalty = useLoyaltyStore
    .getState()
    .entries.filter((entry) => entry.customerId === customer.id);
  const consent = useConsentStore.getState();
  return {
    exportedAt: now.toISOString(),
    profile: { ...profile, hasPassword: Boolean(customer.passwordHash) },
    orders: orders.orders.filter((order) => order.customerId === customer.id),
    returns: orders.returns.filter((request) => request.customerId === customer.id),
    reviews: reviews.reviews.filter((review) => review.customerId === customer.id),
    questions: reviews.questions.filter((question) => question.customerId === customer.id),
    wishlist: useWishlistStore.getState().items,
    rewards: { ...summarize(loyalty), ledger: loyalty },
    subscriptions: useSubscriptionStore
      .getState()
      .subscriptions.filter((subscription) => subscription.customerId === customer.id),
    savedCards: usePaymentMethodStore
      .getState()
      .cards.filter((card) => card.customerId === customer.id)
      .map(({ brand, last4, expMonth, expYear, holder, isDefault }) => ({
        brand,
        last4,
        expMonth,
        expYear,
        holder,
        isDefault,
      })),
    giftCards: useGiftCardStore
      .getState()
      .cards.filter((card) => card.purchaserId === customer.id || card.ownerId === customer.id)
      .map(({ code, balance, initialBalance, expiresAt, source }) => ({
        code,
        balance,
        initialBalance,
        expiresAt,
        source,
      })),
    notifications: useNotificationStore
      .getState()
      .notifications.filter((item) => item.userId === customer.id),
    consent: {
      analytics: consent.analytics,
      marketing: consent.marketing,
      personalization: consent.personalization,
      decidedAt: consent.decidedAt,
    },
  };
}

/** Lower-case without accents; Turkish "İ" and "ı" count as "i". */
const foldWord = (text: string, locale: string) =>
  text.trim().toLocaleLowerCase(locale).replace(/ı/g, "i").normalize("NFD").replace(/\p{M}/gu, "");

/**
 * Whether the visitor typed the (translated) confirmation word. Case and accents don't matter,
 * so "löschen" confirms "LÖSCHEN" and "sil" confirms "SİL" on any keyboard.
 */
export const isConfirmationWord = (typed: string, word: string, locale: string) =>
  typed.trim() !== "" && foldWord(typed, locale) === foldWord(word, locale);

/**
 * Deletes the account: the customer record and their personal data go; orders and returns stay
 * for the store's records, anonymised; reviews stay without the name. Signs out.
 */
export function deleteCustomerAccount(customer: Customer): boolean {
  if (customer.isOperator) return false;
  const id = customer.id;
  useOrdersStore.setState((state) => ({
    orders: state.orders.map((order) =>
      order.customerId === id
        ? {
            ...order,
            customerId: null,
            email: "",
            phone: "",
            shippingAddress: null,
            billingAddress: null,
            giftMessage: "",
          }
        : order
    ),
    returns: state.returns.map((request) =>
      request.customerId === id ? { ...request, customerId: null, comment: "" } : request
    ),
  }));
  useReviewStore.setState((state) => ({
    reviews: state.reviews.map((review) =>
      review.customerId === id ? { ...review, customerId: null, name: "" } : review
    ),
    questions: state.questions.map((question) =>
      question.customerId === id ? { ...question, customerId: null, name: "" } : question
    ),
  }));
  useGiftCardStore.setState((state) => ({
    cards: state.cards.map((card) =>
      card.purchaserId === id || card.ownerId === id
        ? {
            ...card,
            purchaserId: card.purchaserId === id ? null : card.purchaserId,
            ownerId: card.ownerId === id ? null : card.ownerId,
          }
        : card
    ),
  }));
  useLoyaltyStore.getState().removeCustomer(id);
  usePaymentMethodStore.getState().removeCustomer(id);
  useSubscriptionStore.getState().removeCustomer(id);
  useNotificationStore.getState().clearAll(id);
  useWishlistStore.getState().clear();
  logout();
  useCustomersStore.getState().remove(id);
  return true;
}
