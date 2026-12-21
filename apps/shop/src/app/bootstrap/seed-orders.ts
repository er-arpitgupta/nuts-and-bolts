import { BRANCHES } from "@nb/commerce/location";
import type { Address } from "@nb/commerce/account";
import {
  useOrdersStore,
  type Order,
  type OrderEvent,
  type OrderLine,
  type ReturnRequest,
} from "@/entities/order";
import { optionsFor, variantId } from "@/entities/product";
import type { SeedContext } from "./seed";

/** A real variant of a seeded product: its first colour in `size`, with an English label. */
function variantOf(productId: number, category: string, size: string) {
  const color = optionsFor(productId, category).colors[0]?.id ?? null;
  const label = [color && color[0]!.toUpperCase() + color.slice(1), size]
    .filter(Boolean)
    .join(" / ");
  return { variantId: variantId(productId, color, size), variantLabel: label };
}

const DAY = 86_400_000;
/** Seed totals use the same rules as checkout: delivery is free from $75, sales tax 8.25%. */
const STANDARD_SHIPPING = 5.99;
const FREE_SHIPPING_FROM = 75;
const TAX_RATE = 0.0825;
const round2 = (value: number) => Math.round(value * 100) / 100;

/** Catalogue snapshot of the products in seeded orders (orders keep what was bought). */
const SNAPSHOT = {
  shirt: {
    productId: 85,
    title: "Man Plaid Shirt",
    sku: "MEN-CLA-PLA-085",
    category: "mens-shirts",
    unitPrice: 27.99,
    compareAtPrice: 34.99,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/mens-shirts/man-plaid-shirt/thumbnail.webp",
  },
  airpods: {
    productId: 100,
    title: "Apple Airpods",
    sku: "MOB-APP-APP-100",
    category: "mobile-accessories",
    unitPrice: 109.19,
    compareAtPrice: 129.99,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/thumbnail.webp",
  },
  iphone: {
    productId: 124,
    title: "iPhone X",
    sku: "SMA-APP-IPH-124",
    category: "smartphones",
    unitPrice: 719.99,
    compareAtPrice: 899.99,
    thumbnail: "https://cdn.dummyjson.com/product-images/smartphones/iphone-x/thumbnail.webp",
  },
  palette: {
    productId: 2,
    title: "Eyeshadow Palette with Mirror",
    sku: "BEA-GLA-EYE-002",
    category: "beauty",
    unitPrice: 16.39,
    compareAtPrice: 19.99,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/beauty/eyeshadow-palette-with-mirror/thumbnail.webp",
  },
  bodyWash: {
    productId: 119,
    title: "Olay Ultra Moisture Shea Butter Body Wash",
    sku: "SKI-OLA-OLA-119",
    category: "skin-care",
    unitPrice: 10.91,
    compareAtPrice: 12.99,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/skin-care/olay-ultra-moisture-shea-butter-body-wash/thumbnail.webp",
  },
  handbag: {
    productId: 172,
    title: "Blue Women's Handbag",
    sku: "WOM-FAS-BLU-172",
    category: "womens-bags",
    unitPrice: 40.99,
    compareAtPrice: 49.99,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/womens-bags/blue-women's-handbag/thumbnail.webp",
  },
  dress: {
    productId: 163,
    title: "Girl Summer Dress",
    sku: "TOP-BRD-GIR-163",
    category: "tops",
    unitPrice: 16.19,
    compareAtPrice: 19.99,
    thumbnail: "https://cdn.dummyjson.com/product-images/tops/girl-summer-dress/thumbnail.webp",
  },
} as const;

type SnapshotLine = (typeof SNAPSHOT)[keyof typeof SNAPSHOT];

function line(
  product: SnapshotLine,
  quantity: number,
  extra: Partial<Pick<OrderLine, "variantId" | "variantLabel" | "giftWrap" | "subscription">> = {}
): OrderLine {
  return {
    ...product,
    variantId: null,
    variantLabel: null,
    quantity,
    giftWrap: false,
    gift: false,
    subscription: null,
    preorderDate: null,
    ...extra,
  };
}

function totals(lines: OrderLine[], { express = false, giftWrap = 0 } = {}) {
  const subtotal = round2(lines.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0));
  const shipping = express ? 12.99 : subtotal >= FREE_SHIPPING_FROM ? 0 : STANDARD_SHIPPING;
  const tax = round2(subtotal * TAX_RATE);
  return {
    subtotal,
    discount: 0,
    shipping,
    giftWrap,
    tax,
    giftCards: 0,
    points: 0,
    total: round2(subtotal + shipping + giftWrap + tax),
  };
}

const events = (now: number, steps: Array<[OrderEvent["type"], number]>): OrderEvent[] =>
  steps.map(([type, daysAgo]) => ({
    type,
    at: new Date(now - daysAgo * DAY).toISOString(),
    by: "system",
  }));

/** Five orders of the demo customer (delivered, returned, shipped, processing, ready to collect). */
export function seedOrders({ now, customers }: SeedContext): void {
  const emma = customers.emma;
  const address: Address | null = emma.addresses[0] ?? null;
  const at = (daysAgo: number) => new Date(now.getTime() - daysAgo * DAY).toISOString();
  const base = {
    customerId: emma.id,
    email: emma.email,
    phone: emma.phone,
    currency: "USD" as const,
    shippingAddress: address,
    billingAddress: address,
    promotions: [],
    giftMessage: "",
    pointsRedeemed: 0,
  };
  const card = {
    method: "card" as const,
    detail: "Visa •••• 4242",
    instalments: 1,
    status: "paid" as const,
  };
  const tracking = (number: string) => ({
    carrier: "UPS",
    number,
    url: `https://www.ups.com/track?tracknum=${number}`,
  });

  const returnedLines = [line(SNAPSHOT.dress, 1, variantOf(163, "tops", "S"))];
  const deliveredLines = [
    line(SNAPSHOT.shirt, 2, variantOf(85, "mens-shirts", "M")),
    line(SNAPSHOT.airpods, 1, { giftWrap: true }),
  ];
  const shippedLines = [line(SNAPSHOT.iphone, 1)];
  const processingLines = [
    line(SNAPSHOT.palette, 2),
    line(SNAPSHOT.bodyWash, 1, { subscription: "1m" }),
  ];
  const collectLines = [line(SNAPSHOT.handbag, 1)];
  const store = BRANCHES[0]!;

  const orders: Order[] = [
    {
      ...base,
      id: "ord_seed_1005",
      number: "ORD-SEED-1005",
      createdAt: at(0.2),
      status: "ready_for_pickup",
      lines: collectLines,
      totals: {
        ...totals(collectLines),
        shipping: 0,
        total: round2(totals(collectLines).total - totals(collectLines).shipping),
      },
      fulfilment: {
        method: "click_collect",
        slot: null,
        storeId: store.id,
        estimatedDelivery: at(0),
      },
      payment: { method: "google_pay", detail: "Google Pay", instalments: 1, status: "paid" },
      tracking: null,
      pointsEarned: 41,
      events: events(now.getTime(), [
        ["confirmed", 0.2],
        ["processing", 0.15],
        ["ready_for_pickup", 0.05],
      ]),
    },
    {
      ...base,
      id: "ord_seed_1004",
      number: "ORD-SEED-1004",
      createdAt: at(0.5),
      status: "processing",
      lines: processingLines,
      totals: totals(processingLines),
      fulfilment: { method: "standard", slot: null, storeId: null, estimatedDelivery: at(-4) },
      payment: { method: "apple_pay", detail: "Apple Pay", instalments: 1, status: "paid" },
      tracking: null,
      pointsEarned: 44,
      events: events(now.getTime(), [
        ["confirmed", 0.5],
        ["processing", 0.3],
      ]),
    },
    {
      ...base,
      id: "ord_seed_1003",
      number: "ORD-SEED-1003",
      createdAt: at(3),
      status: "shipped",
      lines: shippedLines,
      totals: totals(shippedLines, { express: true }),
      fulfilment: { method: "express", slot: null, storeId: null, estimatedDelivery: at(-1) },
      payment: {
        method: "klarna",
        detail: "Klarna · Pay in 4",
        instalments: 4,
        status: "authorized",
      },
      tracking: tracking("1Z999AA10123456784"),
      pointsEarned: 720,
      events: events(now.getTime(), [
        ["confirmed", 3],
        ["processing", 2.6],
        ["shipped", 2],
      ]),
    },
    {
      ...base,
      id: "ord_seed_1002",
      number: "ORD-SEED-1002",
      createdAt: at(21),
      status: "delivered",
      lines: deliveredLines,
      totals: totals(deliveredLines, { giftWrap: 4.99 }),
      fulfilment: { method: "standard", slot: null, storeId: null, estimatedDelivery: at(16) },
      payment: card,
      giftMessage: "Happy birthday, Noah! Love, Emma",
      tracking: tracking("1Z999AA10123456771"),
      pointsEarned: 165,
      events: events(now.getTime(), [
        ["confirmed", 21],
        ["processing", 20.5],
        ["shipped", 20],
        ["out_for_delivery", 17],
        ["delivered", 17],
      ]),
    },
    {
      ...base,
      id: "ord_seed_1001",
      number: "ORD-SEED-1001",
      createdAt: at(48),
      status: "returned",
      lines: returnedLines,
      totals: totals(returnedLines),
      fulfilment: { method: "standard", slot: null, storeId: null, estimatedDelivery: at(43) },
      payment: { ...card, status: "refunded" },
      tracking: tracking("1Z999AA10123456760"),
      pointsEarned: 0,
      events: events(now.getTime(), [
        ["confirmed", 48],
        ["shipped", 47],
        ["delivered", 44],
        ["return_requested", 40],
        ["refund_issued", 36],
      ]),
    },
  ];

  const returns: ReturnRequest[] = [
    {
      id: "rma_seed_2002",
      number: "RMA-SEED-2002",
      orderNumber: "ORD-SEED-1002",
      customerId: emma.id,
      createdAt: at(1),
      lines: [
        {
          productId: 85,
          variantId: variantOf(85, "mens-shirts", "M").variantId,
          quantity: 1,
          reason: "too_large",
        },
      ],
      comment: "Lovely shirt but a size too big. Could I get an S instead?",
      exchangeVariantId: variantOf(85, "mens-shirts", "S").variantId,
      refundMethod: "original",
      dropOff: "branch",
      status: "requested",
      refundAmount: null,
      events: events(now.getTime(), [["return_requested", 1]]),
    },
    {
      id: "rma_seed_2001",
      number: "RMA-SEED-2001",
      orderNumber: "ORD-SEED-1001",
      customerId: emma.id,
      createdAt: at(40),
      lines: [
        {
          productId: 163,
          variantId: variantOf(163, "tops", "S").variantId,
          quantity: 1,
          reason: "too_small",
        },
      ],
      comment: "",
      exchangeVariantId: null,
      refundMethod: "original",
      dropOff: "courier",
      status: "refunded",
      refundAmount: totals(returnedLines).total,
      events: events(now.getTime(), [
        ["return_requested", 40],
        ["return_approved", 39],
        ["refund_issued", 36],
      ]),
    },
  ];

  useOrdersStore.getState().replaceAll({ orders, returns });
}
