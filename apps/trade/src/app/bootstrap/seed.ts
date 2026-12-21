import { addDays } from "@nb/platform/lib/date";
import { fromCents, toCents } from "@nb/platform/lib/money";
import {
  ACCOUNT_MANAGERS,
  EMPTY_APPLICATION,
  buildApplication,
  useApplicationStore,
  type ApplicationInput,
  type TradeApplication,
} from "@/entities/application";
import { computeTotals, type CartItem, type ShippingMethod } from "@/entities/cart";
import { buildInvoice, type Invoice } from "@/entities/invoice";
import { notify } from "@/entities/notification";
import { useListStore } from "@/entities/list";
import { type Order, type OrderEvent, type OrderStatus, useOrderStore } from "@/entities/order";
import { buildTiers, unitPriceFor } from "@/entities/product";
import { useQuoteStore, type Quote } from "@/entities/quote";
import { useInvoiceStore } from "@/entities/invoice";
import {
  hashPassword,
  newUserRecord,
  useAccountsStore,
  type Address,
  type Company,
  type User,
} from "@/entities/user";

/**
 * Demo data: two customer companies with buyers, an approver and admins, plus six months of order
 * history (every status), invoices (paid, open, overdue), quotes, requisition lists (including a
 * "Favourites" list), trade-account applications (pending, approved, rejected) and notifications,
 * so every screen has something to show. Seeded once, on first visit. Every product is one the
 * trade storefront sells (see CHANNEL_CATEGORIES.trade).
 */

const ACCOUNT_MANAGER = ACCOUNT_MANAGERS[0]!;

const COMPANIES: Company[] = [
  {
    id: "co-acme",
    name: "Acme Industrial Supply Co.",
    taxId: "US-84-1234567",
    paymentTerms: "NET30",
    creditLimit: 50000,
    poRequired: true,
    taxExempt: false,
    accountManager: ACCOUNT_MANAGER,
    createdAt: "2024-01-15T09:00:00.000Z",
  },
  {
    id: "co-globex",
    name: "Globex Retail Ltd.",
    taxId: "CA-123456789",
    paymentTerms: "NET60",
    creditLimit: 25000,
    poRequired: false,
    taxExempt: true,
    accountManager: ACCOUNT_MANAGER,
    createdAt: "2024-06-02T09:00:00.000Z",
  },
];

const address = (
  id: string,
  fields: Omit<Address, "id" | "label" | "line2" | "company"> & Partial<Address>
): Address => ({
  id,
  label: "",
  line2: "",
  company: "",
  ...fields,
});

const ACME_HQ = address("addr-acme-hq", {
  label: "Head office",
  name: "Acme Receiving",
  company: "Acme Industrial Supply Co.",
  line1: "123 Main St, Floor 4",
  city: "New York",
  region: "NY",
  postalCode: "10001",
  country: "US",
  phone: "212-555-0181",
});
const ACME_WAREHOUSE = address("addr-acme-wh", {
  label: "Warehouse",
  name: "Dock 3",
  company: "Acme Industrial Supply Co.",
  line1: "500 Industrial Pkwy",
  city: "Newark",
  region: "NJ",
  postalCode: "07114",
  country: "US",
  phone: "973-555-0144",
});
const GLOBEX_HQ = address("addr-globex-hq", {
  label: "Head office",
  name: "Globex Purchasing",
  company: "Globex Retail Ltd.",
  line1: "45 King St W, Suite 900",
  city: "Toronto",
  region: "ON",
  postalCode: "M5H 1J8",
  country: "CA",
  phone: "416-555-0199",
});

interface SeedUser {
  id: string;
  name: string;
  email: string;
  password: string;
  companyId: string;
  role: User["role"];
  isSuperAdmin?: boolean;
  isActive?: boolean;
  jobTitle: string;
  phone: string;
  orderLimit: number | null;
  addresses: Address[];
  preferredBranchId?: string;
}

const USERS: SeedUser[] = [
  {
    id: "usr-arpit",
    name: "Arpit Gupta",
    email: "arpit.gupta1@gmail.com",
    password: "abcd1234",
    companyId: "co-acme",
    role: "admin",
    isSuperAdmin: true,
    jobTitle: "Store operations lead",
    phone: "9876543210",
    orderLimit: null,
    addresses: [ACME_HQ, ACME_WAREHOUSE],
    preferredBranchId: "790100",
  },
  {
    id: "usr-neha",
    name: "Neha Sharma",
    email: "neha.sharma@gmail.com",
    password: "pass1234",
    companyId: "co-acme",
    role: "buyer",
    jobTitle: "Purchasing specialist",
    phone: "9123456789",
    orderLimit: 2500,
    addresses: [ACME_HQ, ACME_WAREHOUSE],
    preferredBranchId: "250300",
  },
  {
    id: "usr-simran",
    name: "Simran Kaur",
    email: "simran.kaur@gmail.com",
    password: "hello2025",
    companyId: "co-acme",
    role: "approver",
    jobTitle: "Procurement manager",
    phone: "4475550123",
    orderLimit: 25000,
    addresses: [ACME_HQ],
  },
  {
    id: "usr-rohan",
    name: "Rohan Verma",
    email: "rohan.verma@gmail.com",
    password: "secure5678",
    companyId: "co-globex",
    role: "buyer",
    jobTitle: "Store manager",
    phone: "",
    orderLimit: 1000,
    addresses: [],
  },
  {
    id: "usr-amit",
    name: "Amit Yadav",
    email: "amit.yadav@gmail.com",
    password: "test@123",
    companyId: "co-globex",
    role: "admin",
    jobTitle: "Operations director",
    phone: "6125550178",
    orderLimit: null,
    addresses: [GLOBEX_HQ],
  },
  {
    id: "usr-priya",
    name: "Priya Nair",
    email: "priya.nair@example.com",
    password: "welcome123",
    companyId: "co-acme",
    role: "buyer",
    isActive: false,
    jobTitle: "Intern",
    phone: "",
    orderLimit: 500,
    addresses: [],
  },
];

/** Catalogue snapshots used by seeded orders, quotes and lists (DummyJSON ids, trade channel only). */
const P = {
  airpods: {
    id: 100,
    title: "Apple Airpods",
    sku: "MOB-APP-APP-100",
    price: 129.99,
    moq: 5,
    pack: 5,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/thumbnail.webp",
  },
  magsafe: {
    id: 105,
    title: "Apple MagSafe Battery Pack",
    sku: "MOB-APP-APP-105",
    price: 99.99,
    moq: 5,
    pack: 5,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/mobile-accessories/apple-magsafe-battery-pack/thumbnail.webp",
  },
  macbook: {
    id: 78,
    title: "Apple MacBook Pro 14 Inch Space Grey",
    sku: "LAP-APP-APP-078",
    price: 1999.99,
    moq: 1,
    pack: 1,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/thumbnail.webp",
  },
  tab: {
    id: 160,
    title: "Samsung Galaxy Tab S8 Plus Grey",
    sku: "TAB-SAM-SAM-160",
    price: 599.99,
    moq: 1,
    pack: 1,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-s8-plus-grey/thumbnail.webp",
  },
  whisk: {
    id: 50,
    title: "Black Whisk",
    sku: "KIT-BRD-BLA-050",
    price: 9.99,
    moq: 40,
    pack: 4,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/kitchen-accessories/black-whisk/thumbnail.webp",
  },
  stove: {
    id: 56,
    title: "Electric Stove",
    sku: "KIT-BRD-ELE-056",
    price: 49.99,
    moq: 8,
    pack: 4,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/kitchen-accessories/electric-stove/thumbnail.webp",
  },
  pan: {
    id: 68,
    title: "Pan",
    sku: "KIT-BRD-PRD-068",
    price: 24.99,
    moq: 20,
    pack: 4,
    thumbnail: "https://cdn.dummyjson.com/product-images/kitchen-accessories/pan/thumbnail.webp",
  },
  cups: {
    id: 49,
    title: "Black Aluminium Cup",
    sku: "KIT-BRD-BLA-049",
    price: 5.99,
    moq: 48,
    pack: 4,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/kitchen-accessories/black-aluminium-cup/thumbnail.webp",
  },
  coffee: {
    id: 34,
    title: "Nescafe Coffee",
    sku: "GRO-BRD-NES-034",
    price: 7.99,
    moq: 12,
    pack: 12,
    thumbnail: "https://cdn.dummyjson.com/product-images/groceries/nescafe-coffee/thumbnail.webp",
  },
  apple: {
    id: 16,
    title: "Apple",
    sku: "GRO-BRD-APP-016",
    price: 1.99,
    moq: 12,
    pack: 12,
    thumbnail: "https://cdn.dummyjson.com/product-images/groceries/apple/thumbnail.webp",
  },
  iphone: {
    id: 121,
    title: "iPhone 5s",
    sku: "SMA-APP-IPH-121",
    price: 199.99,
    moq: 3,
    pack: 1,
    thumbnail: "https://cdn.dummyjson.com/product-images/smartphones/iphone-5s/thumbnail.webp",
  },
  oppo: {
    id: 126,
    title: "Oppo F19 Pro Plus",
    sku: "SMA-OPP-OPP-126",
    price: 399.99,
    moq: 1,
    pack: 1,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/smartphones/oppo-f19-pro-plus/thumbnail.webp",
  },
  basketball: {
    id: 140,
    title: "Basketball",
    sku: "SPO-BRD-BAS-140",
    price: 14.99,
    moq: 12,
    pack: 2,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/sports-accessories/basketball/thumbnail.webp",
  },
  racket: {
    id: 152,
    title: "Tennis Racket",
    sku: "SPO-BRD-TEN-152",
    price: 49.99,
    moq: 6,
    pack: 2,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/sports-accessories/tennis-racket/thumbnail.webp",
  },
  wicket: {
    id: 145,
    title: "Cricket Wicket",
    sku: "SPO-BRD-CRI-145",
    price: 29.99,
    moq: 20,
    pack: 2,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/sports-accessories/cricket-wicket/thumbnail.webp",
  },
};
type Snapshot = (typeof P)[keyof typeof P];

const unitPrice = (product: Snapshot, quantity: number) =>
  unitPriceFor(
    { price: product.price, tiers: buildTiers(product.price, product.moq, product.pack) },
    quantity
  );

function orderLines(entries: Array<[Snapshot, number]>) {
  return entries.map(([product, quantity]) => {
    const price = unitPrice(product, quantity);
    return {
      productId: product.id,
      sku: product.sku,
      title: product.title,
      thumbnail: product.thumbnail,
      quantity,
      unitPrice: price,
      lineTotal: fromCents(toCents(price) * quantity),
      backordered: 0,
      quoteNumber: null,
    };
  });
}

interface SeedOrder {
  number: string;
  user: SeedUser;
  daysAgo: number;
  status: OrderStatus;
  lines: Array<[Snapshot, number]>;
  shippingMethod?: ShippingMethod;
  payment?: Order["paymentMethod"];
  po?: string;
  approval?: { by: string; comment?: string; afterHours?: number };
  paidAfterDays?: number;
  tracking?: { carrier: string; number: string };
  notes?: string;
}

const at = (now: Date, daysAgo: number, hours = 0) =>
  new Date(now.getTime() - daysAgo * 86400000 + hours * 3600000).toISOString();

function buildOrder(seed: SeedOrder, now: Date): Order {
  const company = COMPANIES.find((item) => item.id === seed.user.companyId)!;
  const lines = orderLines(seed.lines);
  const shippingMethod = seed.shippingMethod ?? "standard";
  const totals = computeTotals(
    lines.map(
      (line) => ({ lineTotal: line.lineTotal, savings: 0, quantity: line.quantity }) as CartItem
    ),
    { shippingMethod, taxExempt: company.taxExempt }
  );
  const placed = at(now, seed.daysAgo);
  const approvalRequired = seed.user.orderLimit !== null && totals.total > seed.user.orderLimit;
  const events: OrderEvent[] = [{ at: placed, type: "placed", by: seed.user.name }];
  if (approvalRequired) events.push({ at: placed, type: "approval_requested", by: seed.user.name });
  if (seed.approval && seed.status !== "pending_approval") {
    events.push({
      at: at(now, seed.daysAgo, seed.approval.afterHours ?? 3),
      type: seed.status === "rejected" ? "rejected" : "approved",
      by: seed.approval.by,
      ...(seed.approval.comment ? { note: seed.approval.comment } : {}),
    });
  }
  if (["shipped", "delivered"].includes(seed.status))
    events.push({
      at: at(now, seed.daysAgo - 2),
      type: "shipped",
      by: "Arpit Gupta",
      note: seed.tracking ? `${seed.tracking.carrier} ${seed.tracking.number}` : undefined,
    });
  if (seed.status === "delivered")
    events.push({ at: at(now, seed.daysAgo - 5), type: "delivered", by: "Arpit Gupta" });
  if (seed.status === "cancelled")
    events.push({
      at: at(now, seed.daysAgo, 5),
      type: "cancelled",
      by: seed.user.name,
      note: "Ordered the wrong size.",
    });

  const primaryAddress = seed.user.addresses[0] ?? null;
  return {
    id: `ord-seed-${seed.number}`,
    number: seed.number,
    companyId: company.id,
    userId: seed.user.id,
    buyerName: seed.user.name,
    buyerEmail: seed.user.email,
    status: seed.status,
    createdAt: placed,
    updatedAt: events.at(-1)!.at,
    lines,
    totals,
    shippingAddress: shippingMethod === "pickup" ? null : primaryAddress,
    billingAddress: primaryAddress,
    shippingMethod,
    pickupBranchId: shippingMethod === "pickup" ? (seed.user.preferredBranchId ?? "790100") : null,
    requestedDeliveryDate: null,
    estimatedDelivery: addDays(placed, 6).toISOString(),
    paymentMethod: seed.payment ?? "account",
    poNumber: seed.po ?? "",
    notes: seed.notes ?? "",
    approval: {
      required: approvalRequired,
      limit: seed.user.orderLimit,
      decidedBy: seed.approval && seed.status !== "pending_approval" ? seed.approval.by : null,
      decidedAt:
        seed.approval && seed.status !== "pending_approval"
          ? at(now, seed.daysAgo, seed.approval.afterHours ?? 3)
          : null,
      comment: seed.approval?.comment ?? "",
    },
    tracking: seed.tracking ?? null,
    invoiceId: null,
    events,
  };
}

export async function seedDemoData(now: Date = new Date()): Promise<void> {
  const users: User[] = await Promise.all(
    USERS.map(async (seed) =>
      newUserRecord({
        id: seed.id,
        name: seed.name,
        email: seed.email,
        passwordHash: await hashPassword(seed.password),
        companyId: seed.companyId,
        role: seed.role,
        isSuperAdmin: seed.isSuperAdmin ?? false,
        isActive: seed.isActive ?? true,
        jobTitle: seed.jobTitle,
        phone: seed.phone,
        orderLimit: seed.orderLimit,
        addresses: seed.addresses,
        defaultShippingId: seed.addresses.at(-1)?.id ?? null,
        defaultBillingId: seed.addresses[0]?.id ?? null,
        preferredBranchId: seed.preferredBranchId ?? null,
        createdAt: "2025-01-10T09:00:00.000Z",
      })
    )
  );
  useAccountsStore.setState({ users, companies: COMPANIES });

  const [arpit, neha, simran, , amit] = USERS as [SeedUser, SeedUser, SeedUser, SeedUser, SeedUser];
  const seeds: SeedOrder[] = [
    {
      number: "ORD-SEED-1001",
      user: neha,
      daysAgo: 160,
      status: "delivered",
      lines: [
        [P.airpods, 10],
        [P.magsafe, 10],
      ],
      po: "PO-44120",
      paidAfterDays: 21,
      tracking: { carrier: "UPS", number: "1Z999AA10123456784" },
    },
    {
      number: "ORD-SEED-1002",
      user: simran,
      daysAgo: 128,
      status: "delivered",
      lines: [
        [P.tab, 3],
        [P.racket, 10],
      ],
      po: "PO-44187",
      paidAfterDays: 28,
      tracking: { carrier: "FedEx", number: "7712 3456 7890" },
    },
    {
      number: "ORD-SEED-1003",
      user: neha,
      daysAgo: 97,
      status: "delivered",
      lines: [
        [P.whisk, 80],
        [P.stove, 16],
      ],
      po: "PO-44302",
      tracking: { carrier: "DHL", number: "JD014600006281230" },
    },
    {
      number: "ORD-SEED-1004",
      user: amit,
      daysAgo: 75,
      status: "delivered",
      lines: [
        [P.basketball, 36],
        [P.racket, 20],
      ],
      payment: "card",
      tracking: { carrier: "Canada Post", number: "7023 2109 8812 4401" },
    },
    {
      number: "ORD-SEED-1005",
      user: neha,
      daysAgo: 52,
      status: "cancelled",
      lines: [[P.pan, 20]],
      po: "PO-44410",
    },
    {
      number: "ORD-SEED-1006",
      user: simran,
      daysAgo: 38,
      status: "delivered",
      lines: [
        [P.macbook, 2],
        [P.airpods, 5],
      ],
      po: "PO-44488",
      paidAfterDays: 14,
      tracking: { carrier: "UPS", number: "1Z999AA10123459912" },
    },
    {
      number: "ORD-SEED-1007",
      user: neha,
      daysAgo: 21,
      status: "rejected",
      lines: [[P.macbook, 3]],
      po: "PO-44520",
      approval: {
        by: "Simran Kaur",
        comment: "Laptops are on hold until the Q3 budget review. Please re-submit next month.",
        afterHours: 6,
      },
    },
    {
      number: "ORD-SEED-1008",
      user: amit,
      daysAgo: 12,
      status: "processing",
      lines: [
        [P.iphone, 5],
        [P.oppo, 4],
      ],
      shippingMethod: "express",
    },
    {
      number: "ORD-SEED-1009",
      user: neha,
      daysAgo: 7,
      status: "shipped",
      lines: [
        [P.apple, 48],
        [P.wicket, 20],
      ],
      po: "PO-44601",
      tracking: { carrier: "UPS", number: "1Z999AA10123461177" },
    },
    {
      number: "ORD-SEED-1010",
      user: neha,
      daysAgo: 3,
      status: "processing",
      lines: [
        [P.coffee, 24],
        [P.airpods, 5],
      ],
      po: "PO-44655",
      shippingMethod: "pickup",
    },
    {
      number: "ORD-SEED-1011",
      user: neha,
      daysAgo: 1,
      status: "pending_approval",
      lines: [
        [P.tab, 4],
        [P.magsafe, 10],
      ],
      po: "PO-44690",
      notes: "Needed for the new sales team onboarding.",
    },
  ];

  const orders = seeds.map((seed) => buildOrder(seed, now));
  const invoices: Invoice[] = [];
  for (const [index, order] of orders.entries()) {
    if (["pending_approval", "rejected"].includes(order.status)) continue;
    const seed = seeds[index]!;
    const company = COMPANIES.find((item) => item.id === order.companyId)!;
    const issuedAt = new Date(order.createdAt);
    const invoice = buildInvoice(
      {
        orderId: order.id,
        orderNumber: order.number,
        companyId: order.companyId,
        userId: order.userId,
        buyerName: order.buyerName,
        poNumber: order.poNumber,
        paymentTerms: order.paymentMethod === "card" ? "PREPAID" : company.paymentTerms,
        amount: order.totals.total,
      },
      invoices,
      { now: issuedAt, paid: order.paymentMethod === "card" }
    );
    invoice.number = `INV-SEED-${2001 + index}`;
    if (seed.paidAfterDays !== undefined)
      invoice.paidAt = addDays(issuedAt, seed.paidAfterDays).toISOString();
    if (order.status === "cancelled") invoice.voidedAt = at(now, seed.daysAgo, 5);
    order.invoiceId = invoice.id;
    invoices.push(invoice);
  }
  useOrderStore.setState({ orders: [...orders].reverse() });
  useInvoiceStore.setState({ invoices: [...invoices].reverse() });

  const quoteLine = (
    product: Snapshot,
    quantity: number,
    target: number | null,
    quoted: number | null
  ) => ({
    productId: product.id,
    sku: product.sku,
    title: product.title,
    thumbnail: product.thumbnail,
    quantity,
    listUnitPrice: unitPrice(product, quantity),
    targetUnitPrice: target,
    quotedUnitPrice: quoted,
  });
  const quotes: Quote[] = [
    {
      id: "qte-seed-1",
      number: "RFQ-SEED-3001",
      companyId: "co-acme",
      userId: neha.id,
      buyerName: neha.name,
      buyerEmail: neha.email,
      status: "quoted",
      createdAt: at(now, 6),
      updatedAt: at(now, 4),
      validUntil: addDays(at(now, 4), 30).toISOString(),
      respondedAt: at(now, 4),
      respondedBy: arpit.name,
      lines: [quoteLine(P.macbook, 10, 1750, 1720), quoteLine(P.airpods, 50, 105, 108.5)],
      messages: [
        {
          at: at(now, 6),
          author: neha.name,
          role: "buyer",
          text: "We're equipping a new office. Can you do better on 10 laptops and 50 AirPods?",
        },
        {
          at: at(now, 4),
          author: arpit.name,
          role: "seller",
          text: "Happy to help. These prices include free express shipping. Valid for 30 days.",
        },
      ],
    },
    {
      id: "qte-seed-2",
      number: "RFQ-SEED-3002",
      companyId: "co-acme",
      userId: neha.id,
      buyerName: neha.name,
      buyerEmail: neha.email,
      status: "requested",
      createdAt: at(now, 1),
      updatedAt: at(now, 1),
      validUntil: null,
      respondedAt: null,
      respondedBy: null,
      lines: [quoteLine(P.coffee, 480, 6.5, null), quoteLine(P.cups, 200, null, null)],
      messages: [
        {
          at: at(now, 1),
          author: neha.name,
          role: "buyer",
          text: "Quarterly restock for our staff canteens.",
        },
      ],
    },
    {
      id: "qte-seed-3",
      number: "RFQ-SEED-3003",
      companyId: "co-globex",
      userId: amit.id,
      buyerName: amit.name,
      buyerEmail: amit.email,
      status: "accepted",
      createdAt: at(now, 30),
      updatedAt: at(now, 26),
      validUntil: addDays(at(now, 28), 30).toISOString(),
      respondedAt: at(now, 28),
      respondedBy: arpit.name,
      lines: [quoteLine(P.basketball, 180, 12, 12.5)],
      messages: [],
    },
  ];
  useQuoteStore.setState({ quotes });

  const list = (
    id: string,
    name: string,
    description: string,
    shared: boolean,
    items: Array<[Snapshot, number]>
  ) => ({
    id,
    userId: neha.id,
    companyId: "co-acme",
    ownerName: neha.name,
    name,
    description,
    shared,
    createdAt: at(now, 90),
    updatedAt: at(now, 10),
    items: items.map(([product, quantity]) => ({ productId: product.id, quantity, note: "" })),
  });
  useListStore.setState({
    lists: [
      list(
        "lst-seed-1",
        "Monthly office restock",
        "Re-order on the first Monday of each month.",
        false,
        [
          [P.airpods, 5],
          [P.magsafe, 5],
          [P.coffee, 24],
        ]
      ),
      list("lst-seed-2", "Canteen essentials", "Shared with the facilities team.", true, [
        [P.coffee, 48],
        [P.cups, 48],
        [P.apple, 24],
        [P.pan, 20],
      ]),
      // Favourites are a private requisition list (the "Save to list" button on products).
      list("lst-seed-3", "Favourites", "", false, [
        [P.macbook, 1],
        [P.airpods, 5],
        [P.tab, 1],
        [P.whisk, 40],
        [P.basketball, 12],
      ]),
    ],
  });

  useApplicationStore.setState({ applications: seedApplications(now, arpit.name) });

  const recent = (days: number) => new Date(now.getTime() - days * 86400000);
  notify(
    USERS.map((user) => user.id),
    "welcome",
    {},
    "/",
    recent(170)
  );
  notify(
    [neha.id],
    "order_rejected",
    { order: "ORD-SEED-1007", approver: simran.name },
    "/account/orders/ORD-SEED-1007",
    recent(21)
  );
  notify(
    [neha.id],
    "order_shipped",
    { order: "ORD-SEED-1009", carrier: "UPS" },
    "/account/orders/ORD-SEED-1009",
    recent(5)
  );
  notify(
    [neha.id],
    "quote_responded",
    { quote: "RFQ-SEED-3001" },
    "/account/quotes/qte-seed-1",
    recent(4)
  );
  notify(
    [neha.id],
    "order_pending_approval",
    { order: "ORD-SEED-1011" },
    "/account/orders/ORD-SEED-1011",
    recent(1)
  );
  notify(
    [simran.id],
    "approval_requested",
    { order: "ORD-SEED-1011", buyer: neha.name, total: orders.at(-1)!.totals.total },
    "/account/approvals",
    recent(1)
  );
  notify(
    [arpit.id],
    "quote_requested",
    { quote: "RFQ-SEED-3002", buyer: neha.name },
    "/account/quotes/qte-seed-2",
    recent(1)
  );
  notify(
    [arpit.id],
    "application_submitted",
    { reference: "APP-SEED-4001", company: "Harbor View Hotels Inc." },
    "/admin/applications/app-seed-1",
    recent(2)
  );
}

/** Demo applications to review (pending), one that opened Globex's account and one declined. */
function seedApplications(now: Date, operator: string): TradeApplication[] {
  const days = (count: number, hours = 0) =>
    new Date(now.getTime() - count * 86400000 + hours * 3600000);
  const make = (input: Partial<ApplicationInput>, id: string, reference: string, submitted: Date) =>
    buildApplication(
      { ...EMPTY_APPLICATION, acceptedTerms: true, ...input },
      { id, reference, now: submitted }
    );

  const pending = make(
    {
      legalName: "Harbor View Hotels Inc.",
      tradingName: "Harbor View Hotels",
      taxId: "46-2915573",
      industry: "hospitality",
      website: "harborviewhotels.example",
      employees: "250-999",
      monthlySpend: "25k-100k",
      contactName: "Maria Lopez",
      jobTitle: "Purchasing manager",
      email: "maria.lopez@harborviewhotels.example",
      phone: "+1 (305) 555-0128",
      line1: "1200 Ocean Drive",
      city: "Miami Beach",
      region: "FL",
      postalCode: "33139",
      country: "US",
      requestedTerms: "NET30",
      referral: "trade-show",
      message:
        "We run four hotels in Florida and want one supplier for kitchen, breakfast-room and housekeeping supplies. Can you deliver to each property separately?",
    },
    "app-seed-1",
    "APP-SEED-4001",
    days(2, -3)
  );

  const globex = make(
    {
      legalName: "Globex Retail Ltd.",
      taxId: "CA-123456789",
      industry: "retail",
      website: "globexretail.example",
      employees: "50-249",
      monthlySpend: "5k-25k",
      contactName: "Amit Yadav",
      jobTitle: "Operations director",
      email: "amit.yadav@gmail.com",
      phone: "6125550178",
      line1: "45 King St W, Suite 900",
      city: "Toronto",
      region: "ON",
      postalCode: "M5H 1J8",
      country: "CA",
      requestedTerms: "NET60",
      referral: "recommendation",
      message: "Sports and electronics accessories for our 12 stores.",
    },
    "app-seed-2",
    "APP-SEED-4002",
    new Date("2024-05-29T15:20:00.000Z")
  );
  const approved: TradeApplication = {
    ...globex,
    status: "approved",
    updatedAt: "2024-06-02T09:00:00.000Z",
    decision: {
      outcome: "approved",
      decidedAt: "2024-06-02T09:00:00.000Z",
      decidedBy: operator,
      companyId: "co-globex",
      userId: "usr-amit",
      paymentTerms: "NET60",
      creditLimit: 25000,
      accountManager: ACCOUNT_MANAGER,
    },
  };

  const diner = make(
    {
      legalName: "Sunny Side Diner LLC",
      taxId: "74-0000000",
      industry: "food-service",
      employees: "1-9",
      monthlySpend: "lt-1k",
      contactName: "Tom Becker",
      jobTitle: "Owner",
      email: "tom.becker@sunnysidediner.example",
      phone: "+1 (512) 555-0190",
      line1: "88 Congress Ave",
      city: "Austin",
      region: "TX",
      postalCode: "78701",
      country: "US",
      requestedTerms: "NET60",
      referral: "search",
    },
    "app-seed-3",
    "APP-SEED-4003",
    days(12)
  );
  const rejected: TradeApplication = {
    ...diner,
    status: "rejected",
    updatedAt: days(10).toISOString(),
    decision: {
      outcome: "rejected",
      decidedAt: days(10).toISOString(),
      decidedBy: operator,
      reason:
        "We couldn't verify the EIN against the IRS records. Please apply again with the EIN shown on your IRS confirmation letter (CP 575).",
    },
  };

  return [pending, rejected, approved];
}
