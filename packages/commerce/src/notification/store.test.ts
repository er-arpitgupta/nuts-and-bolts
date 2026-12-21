import { describe, expect, it } from "vitest";
import { notify, useNotificationStore } from "./store";

const state = () => useNotificationStore.getState();

describe("notifications", () => {
  it("delivers once per recipient and ignores empty recipients", () => {
    notify(
      ["a", "a", "b", null, undefined],
      "order_placed",
      { order: "ORD-1" },
      "/account/orders/ORD-1"
    );
    expect(
      state()
        .notifications.map((item) => item.userId)
        .sort()
    ).toEqual(["a", "b"]);
    expect(state().notifications[0]).toMatchObject({
      type: "order_placed",
      params: { order: "ORD-1" },
      readAt: null,
    });
    notify([], "welcome");
    expect(state().notifications).toHaveLength(2);
  });

  it("keeps only the newest 100 per user", () => {
    for (let index = 0; index < 105; index += 1) notify(["a"], "welcome", { index });
    const mine = state().notifications.filter((item) => item.userId === "a");
    expect(mine).toHaveLength(100);
    expect(mine[0]!.params.index).toBe(104);
  });

  it("marks read, marks all read, deletes and clears per user", () => {
    notify(["a", "b"], "welcome");
    notify(["a"], "order_shipped");
    const bId = state().notifications.find((item) => item.userId === "b")!.id;
    state().markRead(bId);
    expect(state().notifications.find((item) => item.id === bId)!.readAt).toBeTruthy();
    state().markAllRead("a");
    expect(state().notifications.every((item) => item.readAt)).toBe(true);
    state().remove(bId);
    state().clearAll("a");
    expect(state().notifications).toHaveLength(0);
  });
});
