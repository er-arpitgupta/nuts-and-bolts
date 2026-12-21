import { describe, expect, it } from "vitest";
import {
  applyEntry,
  expiryFrom,
  generateGiftCardCode,
  giftCardAmountError,
  giftCardProblem,
  isGiftCardCode,
  maskGiftCardCode,
  normalizeGiftCardCode,
  paidForOrder,
} from "./gift-card";
import { findGiftCard, giftCardActions, useCustomerGiftCards, useGiftCardStore } from "./store";
import { renderHook } from "@testing-library/react";

const NOW = new Date(2026, 11, 17, 12);

describe("gift card codes", () => {
  it("normalises, validates, masks and generates codes", () => {
    expect(normalizeGiftCardCode(" gift 2026 demo-0050 ")).toBe("GIFT-2026-DEMO-0050");
    expect(normalizeGiftCardCode("ab")).toBe("AB");
    expect(normalizeGiftCardCode("")).toBe("");
    expect(isGiftCardCode("GIFT-2026-DEMO-0050")).toBe(true);
    expect(isGiftCardCode("GIFT-2026-DEMO")).toBe(false);
    expect(maskGiftCardCode("GIFT-2026-DEMO-0050")).toBe("•••• 0050");
    const code = generateGiftCardCode([], () => 0);
    expect(code).toBe("AAAA-AAAA-AAAA-AAAA");
    expect(
      generateGiftCardCode(
        [code],
        (() => {
          let call = 0;
          return () => (call++ < 16 ? 0 : 0.5);
        })()
      )
    ).not.toBe(code);
    expect(() => generateGiftCardCode([code], () => 0)).toThrow();
  });

  it("checks amounts and expiry", () => {
    expect(giftCardAmountError(50)).toBeNull();
    expect(giftCardAmountError(5)).toBe("giftcards.buy.amountRange");
    expect(giftCardAmountError(501)).toBe("giftcards.buy.amountRange");
    expect(giftCardAmountError(25.5)).toBe("giftcards.buy.amountRange");
    expect(giftCardAmountError(Number.NaN)).toBe("validation.positive");
    expect(expiryFrom(NOW).getFullYear()).toBe(2031);
  });
});

describe("gift card store", () => {
  it("issues, redeems and refunds balances with a ledger", () => {
    const card = giftCardActions.issue(
      { amount: 50, code: "GIFT-2026-DEMO-0050", recipientEmail: " Liam@Example.com " },
      NOW
    );
    expect(card).toMatchObject({
      balance: 50,
      recipientEmail: "liam@example.com",
      source: "purchase",
    });
    expect(giftCardProblem(card, NOW.getTime())).toBeNull();
    expect(findGiftCard("gift2026demo0050")?.id).toBe(card.id);

    expect(giftCardActions.redeem("GIFT-2026-DEMO-0050", 30, "ORD-1", NOW)).toBe(true);
    expect(giftCardActions.redeem("NOPE-NOPE-NOPE-NOPE", 30, "ORD-1", NOW)).toBe(false);
    expect(giftCardActions.redeem("GIFT-2026-DEMO-0050", 0, "ORD-1", NOW)).toBe(false);
    giftCardActions.redeem("GIFT-2026-DEMO-0050", 100, "ORD-2", NOW);
    let saved = findGiftCard(card.code)!;
    expect(saved.balance).toBe(0);
    expect(giftCardProblem(saved, NOW.getTime())).toBe("empty");
    expect(paidForOrder(saved, "ORD-2")).toBe(20);

    expect(giftCardActions.refundOrder("ORD-1", NOW)).toBe(30);
    expect(giftCardActions.refundOrder("ORD-1", NOW)).toBe(0);
    saved = findGiftCard(card.code)!;
    expect(saved.balance).toBe(30);
    expect(saved.ledger.map((entry) => entry.kind)).toEqual([
      "issue",
      "redeem",
      "redeem",
      "refund",
    ]);
    expect(giftCardProblem(null, NOW.getTime())).toBe("unknown");
    expect(giftCardProblem({ ...saved, expiresAt: NOW.toISOString() }, NOW.getTime())).toBe(
      "expired"
    );
    expect(applyEntry(saved, { kind: "issue", amount: 5, orderNumber: null, at: "" }).balance).toBe(
      30
    );
  });

  it("issues store credit once per return and lists a customer's cards", () => {
    const first = giftCardActions.issueStoreCredit(
      { customerId: "cus_1", amount: 16.19, returnNumber: "RMA-1", name: "Emma" },
      NOW
    );
    const again = giftCardActions.issueStoreCredit(
      { customerId: "cus_1", amount: 16.19, returnNumber: "RMA-1", name: "Emma" },
      NOW
    );
    expect(again.id).toBe(first.id);
    giftCardActions.issue({ amount: 25, purchaserId: "cus_2", recipientEmail: "emma@example.com" });
    giftCardActions.issue({ amount: 25 });
    const { result } = renderHook(() => ({
      own: useCustomerGiftCards("cus_1", "Emma@example.com"),
      none: useCustomerGiftCards(null),
    }));
    expect(result.current.own).toHaveLength(2);
    expect(result.current.none).toEqual([]);
    useGiftCardStore.getState().replaceAll([]);
    expect(useGiftCardStore.getState().cards).toEqual([]);
  });
});
