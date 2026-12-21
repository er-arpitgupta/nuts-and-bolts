import { describe, expect, it } from "vitest";
import { amountOverLimit, lastEvent, orderProgress } from "./order-detail";
import { makeOrder } from "./test-fixtures";

const approval = (required: boolean, limit: number | null = 2500) => ({
  required,
  limit,
  decidedBy: null,
  decidedAt: null,
  comment: "",
});

describe("orderProgress", () => {
  it("skips the approval step when the order did not need approval", () => {
    expect(orderProgress(makeOrder({ status: "processing", approval: approval(false) }))).toEqual({
      steps: ["placed", "processing", "shipped", "delivered"],
      current: 1,
    });
  });

  it("marks the approval step active while the order waits for an approver", () => {
    expect(
      orderProgress(makeOrder({ status: "pending_approval", approval: approval(true) }))
    ).toEqual({
      steps: ["placed", "approval", "processing", "shipped", "delivered"],
      current: 1,
    });
  });

  it("treats shipped as done and delivery as in progress, and delivered as complete", () => {
    expect(orderProgress(makeOrder({ status: "shipped", approval: approval(true) }))?.current).toBe(
      4
    );
    expect(
      orderProgress(makeOrder({ status: "delivered", approval: approval(false) }))?.current
    ).toBe(4);
  });

  it("has no progress for rejected or cancelled orders", () => {
    expect(orderProgress(makeOrder({ status: "rejected" }))).toBeNull();
    expect(orderProgress(makeOrder({ status: "cancelled" }))).toBeNull();
  });
});

describe("amountOverLimit", () => {
  it("is the part of the total above the spending limit, never negative", () => {
    expect(amountOverLimit(makeOrder({ total: 3100.1, approval: approval(true, 2500) }))).toBe(
      600.1
    );
    expect(amountOverLimit(makeOrder({ total: 100, approval: approval(false, 2500) }))).toBe(0);
    expect(amountOverLimit(makeOrder({ total: 100, approval: approval(false, null) }))).toBe(0);
  });
});

describe("lastEvent", () => {
  it("returns the most recent event of a type", () => {
    const order = makeOrder({
      events: [
        { at: "2026-12-01T00:00:00.000Z", type: "note", by: "A", note: "first" },
        { at: "2026-12-02T00:00:00.000Z", type: "note", by: "B", note: "second" },
      ],
    });
    expect(lastEvent(order, "note")?.note).toBe("second");
    expect(lastEvent(order, "cancelled")).toBeNull();
  });
});
