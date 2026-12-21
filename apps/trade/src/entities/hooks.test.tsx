import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { useCart } from "@/entities/cart/model/store";
import { useListStore, useVisibleLists } from "@/entities/list/model/list";
import { notify, useNotifications, useUnreadCount } from "@/entities/notification";
import { useOrderByNumber, useOrders } from "@/entities/order/model/store";
import { useQuotes } from "@/entities/quote/model/quote";
import { newUserRecord } from "@/entities/user/api/auth";
import {
  getCompany,
  getCurrentUser,
  getUser,
  useCompanies,
  useUsers,
} from "@/entities/user/model/hooks";
import { useAccountsStore, useSessionStore } from "@/entities/user/model/store";

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } })}
  >
    {children}
  </QueryClientProvider>
);

/**
 * Store hooks must return stable snapshots: a selector that builds a new array on every call makes
 * React re-render forever ("getSnapshot should be cached"). Rendering each hook and updating the
 * store guards against that and checks the selected values.
 */
describe("entity store hooks", () => {
  it("select the signed-in user's data and stay stable between renders", () => {
    const user = newUserRecord({ id: "u", name: "U", email: "u@x.test", companyId: "c" });
    useAccountsStore.setState({
      users: [user],
      companies: [
        {
          id: "c",
          name: "C",
          taxId: "",
          paymentTerms: "NET30",
          creditLimit: 0,
          poRequired: false,
          taxExempt: true,
          accountManager: { name: "", email: "", phone: "" },
          createdAt: "",
        },
      ],
    });
    useSessionStore.getState().setSession({ userId: "u", expiresAt: Date.now() + 60_000 });

    const { result, rerender } = renderHook(
      () => ({
        users: useUsers(),
        companies: useCompanies(),
        cart: useCart({ shippingMethod: "pickup" }),
        lists: useVisibleLists("u", "c"),
        notifications: useNotifications("u"),
        unread: useUnreadCount("u"),
        orders: useOrders(),
        order: useOrderByNumber("ORD-1"),
        quotes: useQuotes(),
      }),
      { wrapper }
    );
    const first = result.current;
    rerender();
    expect(result.current.lists).toBe(first.lists);
    expect(result.current.notifications).toBe(first.notifications);
    expect(result.current.cart.isEmpty).toBe(true);
    expect(result.current.order).toBeNull();

    act(() => {
      notify(["u"], "welcome");
      useListStore.getState().createList({
        userId: "other",
        companyId: "c",
        ownerName: "O",
        name: "Shared",
        description: "",
        shared: true,
      });
    });
    expect(result.current.unread).toBe(1);
    expect(result.current.notifications).toHaveLength(1);
    expect(result.current.lists.map((list) => list.name)).toEqual(["Shared"]);

    expect(getCurrentUser()?.id).toBe("u");
    expect(getUser("u")?.name).toBe("U");
    expect(getCompany("c")?.name).toBe("C");
    expect(getCompany("missing")).toBeNull();
  });
});
