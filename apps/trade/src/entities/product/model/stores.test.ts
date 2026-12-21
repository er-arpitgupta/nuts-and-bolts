import { describe, expect, it } from "vitest";
import {
  BRANCHES,
  findBranch,
  formatBranchAddress,
  isOpenNow,
  searchBranches,
  stockAtBranch,
} from "@nb/commerce/location";
import { addItemToList, mergeNewItems, useListStore } from "@/entities/list/model/list";
import {
  quoteStatus,
  quoteTotals,
  useQuoteStore,
  getQuote,
  type Quote,
} from "@/entities/quote/model/quote";
import { COMPARE_LIMIT, RECENT_LIMIT, useProductActivity } from "@nb/commerce/product";

describe("branches", () => {
  it("finds, formats and searches branches", () => {
    const anchorage = findBranch("790100")!;
    expect(formatBranchAddress(anchorage)).toBe(
      "12101 Industry Way, Bldg. C-1, Anchorage, AK 99515"
    );
    expect(findBranch("nope")).toBeNull();
    expect(searchBranches("calg").map((branch) => branch.id)).toEqual(["210100"]);
    expect(searchBranches("")).toHaveLength(BRANCHES.length);
  });

  it("knows opening hours", () => {
    const branch = findBranch("790100")!;
    expect(isOpenNow(branch, new Date(2026, 11, 16, 9, 0))).toBe(true); // Wednesday morning
    expect(isOpenNow(branch, new Date(2026, 11, 16, 18, 0))).toBe(false);
    expect(isOpenNow(branch, new Date(2026, 11, 20, 10, 0))).toBe(false); // Sunday
  });

  it("splits stock deterministically and never above the total", () => {
    const share = stockAtBranch(100, 67, "790100");
    expect(share).toBe(stockAtBranch(100, 67, "790100"));
    expect(share).toBeLessThanOrEqual(67);
    expect(stockAtBranch(100, 0, "790100")).toBe(0);
  });
});

describe("product activity", () => {
  it("compares at most COMPARE_LIMIT products", () => {
    const { toggleCompare } = useProductActivity.getState();
    for (let id = 1; id <= COMPARE_LIMIT; id += 1) expect(toggleCompare(id)).toBe("added");
    expect(toggleCompare(99)).toBe("full");
    expect(toggleCompare(1)).toBe("removed");
    useProductActivity.getState().removeFromCompare(2);
    expect(useProductActivity.getState().compare).toEqual([3, 4]);
    useProductActivity.getState().clearCompare();
    expect(useProductActivity.getState().compare).toEqual([]);
  });

  it("keeps recently viewed products unique, newest first and capped", () => {
    const { markViewed } = useProductActivity.getState();
    for (let id = 1; id <= RECENT_LIMIT + 3; id += 1) markViewed(id);
    markViewed(5);
    const recent = useProductActivity.getState().recentlyViewed;
    expect(recent).toHaveLength(RECENT_LIMIT);
    expect(recent[0]).toBe(5);
    expect(new Set(recent).size).toBe(recent.length);
    useProductActivity.getState().clearRecent();
    expect(useProductActivity.getState().recentlyViewed).toEqual([]);
  });
});

describe("requisition lists", () => {
  it("creates, edits, fills and deletes lists", () => {
    const store = useListStore.getState();
    const list = store.createList({
      userId: "u",
      companyId: "c",
      ownerName: "U",
      name: "  Restock  ",
      description: " weekly ",
      shared: false,
    });
    expect(list).toMatchObject({ name: "Restock", description: "weekly", items: [] });
    addItemToList(list.id, 1, 6);
    addItemToList(list.id, 1, 6);
    addItemToList(list.id, 2, 1);
    store.updateList(list.id, { name: "Monthly", shared: true });
    const saved = useListStore.getState().lists[0]!;
    expect(saved).toMatchObject({
      name: "Monthly",
      shared: true,
      items: [
        { productId: 1, quantity: 12 },
        { productId: 2, quantity: 1 },
      ],
    });
    store.deleteList(list.id);
    expect(useListStore.getState().lists).toEqual([]);
  });

  it("merges new products into a list without touching the lines it already has", () => {
    const item = (productId: number, quantity = 1, note = "") => ({ productId, quantity, note });
    expect(
      mergeNewItems([item(1, 12, "top shelf")], [item(1, 4), item(2, 6), item(2, 8), item(3)])
    ).toEqual([item(1, 12, "top shelf"), item(2, 6), item(3)]);
    expect(mergeNewItems([], [])).toEqual([]);
  });
});

describe("quote model", () => {
  const quote: Quote = {
    id: "q",
    number: "RFQ-1",
    companyId: "c",
    userId: "u",
    buyerName: "U",
    buyerEmail: "u@x.test",
    status: "quoted",
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
    messages: [],
    validUntil: "2026-02-01T00:00:00.000Z",
    respondedAt: null,
    respondedBy: null,
    lines: [
      {
        productId: 1,
        sku: "A",
        title: "A",
        thumbnail: "",
        quantity: 10,
        listUnitPrice: 10,
        targetUnitPrice: null,
        quotedUnitPrice: 8.5,
      },
      {
        productId: 2,
        sku: "B",
        title: "B",
        thumbnail: "",
        quantity: 3,
        listUnitPrice: 0.1,
        targetUnitPrice: null,
        quotedUnitPrice: null,
      },
    ],
  };

  it("totals list and quoted prices in cents", () => {
    expect(quoteTotals(quote)).toEqual({ list: 100.3, quoted: 85.3, savings: 15 });
  });

  it("derives expiry from the validity date", () => {
    expect(quoteStatus(quote, new Date("2026-01-15"))).toBe("quoted");
    expect(quoteStatus(quote, new Date("2026-03-01"))).toBe("expired");
    expect(quoteStatus({ ...quote, status: "accepted" }, new Date("2026-03-01"))).toBe("accepted");
  });

  it("stores and updates quotes", () => {
    useQuoteStore.getState().add(quote);
    useQuoteStore.getState().update("q", (current) => ({ ...current, status: "declined" }));
    expect(getQuote("q")?.status).toBe("declined");
    expect(getQuote("missing")).toBeNull();
  });
});
