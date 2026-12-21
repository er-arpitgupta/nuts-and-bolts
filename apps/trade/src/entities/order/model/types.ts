import type { CartTotals, ShippingMethod } from "@/entities/cart/model/cart";
import type { Address } from "@/entities/user/model/types";

export const ORDER_STATUSES = [
  "pending_approval",
  "processing",
  "shipped",
  "delivered",
  "rejected",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type PaymentMethod = "account" | "card";

export interface OrderLine {
  productId: number;
  sku: string;
  title: string;
  thumbnail: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  backordered: number;
  quoteNumber: string | null;
}

export type OrderEventType =
  | "placed"
  | "approval_requested"
  | "approved"
  | "rejected"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "note";

export interface OrderEvent {
  at: string;
  type: OrderEventType;
  by: string;
  note?: string;
}

export interface Order {
  id: string;
  number: string;
  companyId: string;
  userId: string;
  buyerName: string;
  buyerEmail: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  lines: OrderLine[];
  totals: CartTotals;
  shippingAddress: Address | null;
  billingAddress: Address | null;
  shippingMethod: ShippingMethod;
  pickupBranchId: string | null;
  requestedDeliveryDate: string | null;
  estimatedDelivery: string | null;
  paymentMethod: PaymentMethod;
  poNumber: string;
  notes: string;
  approval: {
    required: boolean;
    limit: number | null;
    decidedBy: string | null;
    decidedAt: string | null;
    comment: string;
  };
  tracking: { carrier: string; number: string } | null;
  invoiceId: string | null;
  events: OrderEvent[];
}
