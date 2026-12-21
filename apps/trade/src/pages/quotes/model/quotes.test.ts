import { describe, expect, it } from "vitest";
import { buildTiers } from "@/entities/product/model/pricing";
import type { Product } from "@/entities/product/model/types";
import type { Quote } from "@/entities/quote";
import type { User } from "@/entities/user";
import {
  decodeItems,
  draftLines,
  parsePrice,
  parseResponsePrices,
  responseTotal,
  statusCounts,
  validateDraft,
  validity,
  visibleQuotes,
} from "./quotes";

const now = new Date("2026-12-16T12:00:00.000Z");

const quote = (id: string, patch: Partial<Quote> = {}): Quote => ({
  id,
  number: `RFQ-${id}`,
  companyId: "co-a",
  userId: "u-buyer",
  buyerName: "Buyer",
  buyerEmail: "b@example.com",
  status: "requested",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  lines: [
    {
      productId: 1,
      sku: "A",
      title: "A",
      thumbnail: "",
      quantity: 10,
      listUnitPrice: 5,
      targetUnitPrice: null,
      quotedUnitPrice: null,
    },
    {
      productId: 2,
      sku: "B",
      title: "B",
      thumbnail: "",
      quantity: 2,
      listUnitPrice: 100,
      targetUnitPrice: 90,
      quotedUnitPrice: null,
    },
  ],
  messages: [],
  validUntil: null,
  respondedAt: null,
  respondedBy: null,
  ...patch,
});

const user = (patch: Partial<User>): User =>
  ({
    id: "u-buyer",
    companyId: "co-a",
    role: "buyer",
    isSuperAdmin: false,
    isActive: true,
    ...patch,
  }) as User;

describe("visibleQuotes", () => {
  const quotes = [
    quote("own", { createdAt: "2026-12-02T00:00:00.000Z" }),
    quote("colleague", { userId: "u-other" }),
    quote("other-company", { companyId: "co-b", userId: "u-x" }),
    quote("expired", {
      status: "quoted",
      validUntil: "2026-12-10T00:00:00.000Z",
      createdAt: "2026-11-01T00:00:00.000Z",
    }),
  ];

  it("shows buyers their own quotes, approvers their company's and the store everything", () => {
    expect(visibleQuotes(quotes, user({}), now).map((row) => row.quote.id)).toEqual([
      "own",
      "expired",
    ]);
    expect(
      visibleQuotes(quotes, user({ id: "u-approver", role: "approver" }), now).map(
        (row) => row.quote.id
      )
    ).toEqual(["own", "colleague", "expired"]);
    expect(visibleQuotes(quotes, user({ id: "admin", isSuperAdmin: true }), now)).toHaveLength(4);
    expect(visibleQuotes(quotes, null, now)).toEqual([]);
  });

  it("derives the expired status and counts statuses", () => {
    const rows = visibleQuotes(quotes, user({ isSuperAdmin: true }), now);
    expect(rows.find((row) => row.quote.id === "expired")?.status).toBe("expired");
    expect(statusCounts(rows)).toEqual({ requested: 3, expired: 1 });
  });
});

describe("validity", () => {
  it("counts whole days left and the remaining share of the period", () => {
    const priced = {
      respondedAt: "2026-12-06T12:00:00.000Z",
      validUntil: "2026-12-26T12:00:00.000Z",
    };
    expect(validity(priced, now)).toEqual({ expired: false, daysLeft: 10, remaining: 0.5 });
    expect(validity({ ...priced, validUntil: "2026-12-16T20:00:00.000Z" }, now)).toMatchObject({
      expired: false,
      daysLeft: 0,
    });
    expect(validity({ ...priced, validUntil: "2026-12-15T00:00:00.000Z" }, now)).toMatchObject({
      expired: true,
      daysLeft: 0,
      remaining: 0,
    });
    expect(validity({ validUntil: null, respondedAt: null }, now)).toBeNull();
  });
});

describe("parsePrice / decodeItems", () => {
  it("parses positive prices with a dot or a comma", () => {
    expect(parsePrice("12.5")).toBe(12.5);
    expect(parsePrice(" 7,25 ")).toBe(7.25);
    for (const value of ["", "0", "-2", "abc", "1e3", "1.005"])
      expect(parsePrice(value)).toBeNull();
  });

  it("decodes product/quantity pairs and ignores malformed ones", () => {
    expect(decodeItems("100:50,105:10,x:1,7:0,8")).toEqual([
      { productId: 100, quantity: 50 },
      { productId: 105, quantity: 10 },
    ]);
    expect(decodeItems(null)).toEqual([]);
  });
});

describe("request form", () => {
  const product = (id: number, moq: number, packSize: number): Product =>
    ({ id, price: 10, moq, packSize, tiers: buildTiers(10, moq, packSize) }) as Product;
  const byId = new Map([product(1, 6, 6), product(2, 1, 1)].map((item) => [item.id, item]));

  it("builds lines with MOQ/pack quantities, merges duplicates and skips unknown products", () => {
    const lines = draftLines(
      [
        { productId: 1, quantity: 4 },
        { productId: 2, quantity: 3 },
        { productId: 1, quantity: 4 },
        { productId: 99, quantity: 1 },
      ],
      byId
    );
    expect(lines.map((line) => [line.product.id, line.quantity])).toEqual([
      [1, 12],
      [2, 3],
    ]);
  });

  it("validates optional target prices", () => {
    const [first, second] = draftLines(
      [
        { productId: 1, quantity: 6 },
        { productId: 2, quantity: 1 },
      ],
      byId
    );
    expect(
      validateDraft([
        { ...first!, target: "" },
        { ...second!, target: "9.5" },
      ])
    ).toEqual({ errors: {}, empty: false });
    expect(validateDraft([{ ...first!, target: "free" }])).toEqual({
      errors: { 1: "validation.positive" },
      empty: false,
    });
    expect(validateDraft([]).empty).toBe(true);
  });
});

describe("seller response", () => {
  it("parses one price per line and totals the response", () => {
    const priced = quote("q");
    expect(parseResponsePrices(priced, { 1: "4.5", 2: "" })).toEqual({
      prices: { 1: 4.5 },
      invalid: [2],
    });
    expect(responseTotal(priced, { 1: 4.5, 2: 95 })).toBe(235);
    expect(responseTotal(priced, {})).toBe(250);
  });
});
