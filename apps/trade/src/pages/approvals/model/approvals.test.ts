import { describe, expect, it } from "vitest";
import { makeOrder, makeUser } from "@/pages/orders/model/test-fixtures";
import { approvalHistory, decisionOf, pendingApprovals } from "./approvals";

const decided = (decidedAt: string) => ({
  required: true,
  limit: 500,
  decidedBy: "Al",
  decidedAt,
  comment: "",
});

describe("approval queue", () => {
  const buyer = makeUser({ id: "buyer" });
  const approver = makeUser({ id: "approver", role: "approver" });
  const operator = makeUser({ id: "op", role: "admin", isSuperAdmin: true, companyId: "store" });
  const orders = [
    makeOrder({
      id: "new",
      userId: "buyer",
      status: "pending_approval",
      createdAt: "2026-12-15T00:00:00.000Z",
    }),
    makeOrder({
      id: "old",
      userId: "buyer",
      status: "pending_approval",
      createdAt: "2026-12-01T00:00:00.000Z",
    }),
    makeOrder({ id: "own", userId: "approver", status: "pending_approval" }),
    makeOrder({ id: "elsewhere", userId: "x", companyId: "co-b", status: "pending_approval" }),
    makeOrder({ id: "ok", status: "processing", approval: decided("2026-12-05T00:00:00.000Z") }),
    makeOrder({ id: "no", status: "rejected", approval: decided("2026-12-09T00:00:00.000Z") }),
    makeOrder({
      id: "far",
      companyId: "co-b",
      status: "rejected",
      approval: decided("2026-12-10T00:00:00.000Z"),
    }),
  ];

  it("waits for decisions on other buyers' orders of the same company, oldest first", () => {
    expect(pendingApprovals(orders, approver).map((order) => order.id)).toEqual(["old", "new"]);
    expect(pendingApprovals(orders, buyer)).toEqual([]);
    expect(pendingApprovals(orders, operator).map((order) => order.id)).toContain("elsewhere");
  });

  it("lists decided orders of the company, latest decision first", () => {
    expect(approvalHistory(orders, approver).map((order) => order.id)).toEqual(["no", "ok"]);
    expect(approvalHistory(orders, operator).map((order) => order.id)).toEqual(["far", "no", "ok"]);
    expect(approvalHistory(orders, buyer)).toEqual([]);
  });

  it("derives the decision from the status", () => {
    expect(decisionOf({ status: "rejected" })).toBe("rejected");
    expect(decisionOf({ status: "cancelled" })).toBe("approved");
    expect(decisionOf({ status: "delivered" })).toBe("approved");
  });
});
