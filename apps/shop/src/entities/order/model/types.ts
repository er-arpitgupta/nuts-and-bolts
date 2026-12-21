import type { Address } from "@nb/commerce/account";

/** Order lifecycle (labels: `orders.status.<status>`). */
export const ORDER_STATUSES = [
  "pending_payment",
  "confirmed",
  "processing",
  "shipped",
  "out_for_delivery",
  "delivered",
  "ready_for_pickup",
  "collected",
  "cancelled",
  "returned",
  "partially_returned",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Ways to pay (labels: `payments.method.<method>`); wallets, BNPL and local methods are simulated. */
export type PaymentMethod =
  | "card"
  | "apple_pay"
  | "google_pay"
  | "paypal"
  | "klarna"
  | "afterpay"
  | "upi"
  | "ideal"
  | "cod"
  | "gift_card";

export type FulfilmentMethod = "standard" | "express" | "next_day" | "click_collect";

export interface OrderLine {
  productId: number;
  variantId: string | null;
  title: string;
  /** "Navy / M" (English colour name at order time; screens re-translate from `variantId`). */
  variantLabel: string | null;
  sku: string;
  thumbnail: string;
  category: string;
  unitPrice: number;
  compareAtPrice: number | null;
  quantity: number;
  giftWrap: boolean;
  /** Free gift from a promotion. */
  gift: boolean;
  subscription: string | null;
  preorderDate: string | null;
}

export interface OrderTotals {
  subtotal: number;
  /** Promotion discounts (codes and automatic offers). */
  discount: number;
  shipping: number;
  giftWrap: number;
  tax: number;
  /** Paid with gift cards. */
  giftCards: number;
  /** Paid with loyalty points. */
  points: number;
  /** Charged to the payment method. */
  total: number;
}

type OrderEventType =
  | OrderStatus
  | "note"
  | "return_requested"
  | "return_approved"
  | "return_rejected"
  | "refund_issued"
  | "tracking_added";

export interface OrderEvent {
  type: OrderEventType;
  at: string;
  /** Free text (operator note, rejection reason…). */
  note?: string;
  /** "customer", "operator" or "system". */
  by: "customer" | "operator" | "system";
}

export interface OrderPayment {
  method: PaymentMethod;
  /** Card brand and last digits, wallet account, BNPL plan… */
  detail: string | null;
  /** Number of instalments (BNPL), 1 otherwise. */
  instalments: number;
  status: "authorized" | "paid" | "pending" | "refunded" | "partially_refunded";
}

export interface Order {
  id: string;
  /** ORD-YYMMDD-NNNN */
  number: string;
  /** Null for guest orders. */
  customerId: string | null;
  email: string;
  phone: string;
  createdAt: string;
  status: OrderStatus;
  lines: OrderLine[];
  totals: OrderTotals;
  currency: "USD";
  shippingAddress: Address | null;
  billingAddress: Address | null;
  fulfilment: {
    method: FulfilmentMethod;
    /** Delivery slot (YYYY-MM-DD + window id) for next-day and express delivery. */
    slot: { date: string; window: string } | null;
    /** Branch id for click & collect. */
    storeId: string | null;
    estimatedDelivery: string | null;
  };
  payment: OrderPayment;
  /** Applied promotion ids and codes. */
  promotions: Array<{ id: string; code: string | null; amount: number }>;
  giftMessage: string;
  tracking: { carrier: string; number: string; url: string } | null;
  pointsEarned: number;
  pointsRedeemed: number;
  events: OrderEvent[];
}

export type ReturnReason =
  | "too_small"
  | "too_large"
  | "not_as_described"
  | "damaged"
  | "wrong_item"
  | "changed_mind"
  | "other";

export type ReturnStatus = "requested" | "approved" | "rejected" | "received" | "refunded";

/** A return / RMA (RMA-YYMMDD-NNNN). */
export interface ReturnRequest {
  id: string;
  number: string;
  orderNumber: string;
  customerId: string | null;
  createdAt: string;
  lines: Array<{
    productId: number;
    variantId: string | null;
    quantity: number;
    reason: ReturnReason;
  }>;
  comment: string;
  /** Exchange for another size/colour instead of a refund. */
  exchangeVariantId: string | null;
  refundMethod: "original" | "store_credit";
  /** Drop-off at a branch or courier pick-up. */
  dropOff: "branch" | "courier";
  status: ReturnStatus;
  refundAmount: number | null;
  events: OrderEvent[];
}
