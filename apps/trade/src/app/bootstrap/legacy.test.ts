import { describe, expect, it } from "vitest";
import { STORAGE_PREFIX } from "@nb/platform/lib/persisted-store";
import { useListStore } from "@/entities/list";
import { newUserRecord, useAccountsStore } from "@/entities/user";
import { FAVOURITES_LIST_NAME, migrateFavorites, takeLegacyFavorites } from "./legacy";

const LISTS_KEY = `${STORAGE_PREFIX}lists`;
const CACHE_KEY = `${STORAGE_PREFIX}catalog-cache`;

function seedUsers() {
  useAccountsStore.setState({
    users: [
      newUserRecord({ id: "u1", name: "Bea Buyer", email: "bea@acme.example", companyId: "acme" }),
      newUserRecord({ id: "u2", name: "Al", email: "al@acme.example", companyId: "acme" }),
    ],
    companies: [],
  });
}

const favourites = () =>
  useListStore.getState().lists.filter((list) => list.name === FAVOURITES_LIST_NAME);

describe("legacy favourites", () => {
  it("reads the stored favourites once and removes them from storage", () => {
    localStorage.setItem(
      LISTS_KEY,
      JSON.stringify({
        state: { lists: [], favorites: { u1: [50, "51", 50, -3, 1.5, "x"], u2: [], u3: "bad" } },
        version: 1,
      })
    );
    expect(takeLegacyFavorites()).toEqual({ u1: [50, 51] });
    expect(useListStore.getState()).not.toHaveProperty("favorites");
    expect(JSON.parse(localStorage.getItem(LISTS_KEY) ?? "{}").state).not.toHaveProperty(
      "favorites"
    );
    expect(takeLegacyFavorites()).toEqual({});
  });

  it("ignores storage without favourites", () => {
    expect(takeLegacyFavorites()).toEqual({});
    localStorage.setItem(LISTS_KEY, "not json");
    expect(takeLegacyFavorites()).toEqual({});
  });

  it("turns them into a private “Favourites” list of products the trade sells", () => {
    seedUsers();
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        version: 2,
        savedAt: Date.now(),
        products: [
          { id: 50, category: "kitchen-accessories", moq: 40 },
          { id: 100, category: "mobile-accessories", moq: 10 },
          { id: 1, category: "beauty", moq: 48 },
        ],
      })
    );
    expect(migrateFavorites({ u1: [50, 1, 100, 999], u2: [1], ghost: [50] })).toBe(1);

    const [list] = favourites();
    expect(favourites()).toHaveLength(1);
    expect(list).toMatchObject({
      userId: "u1",
      companyId: "acme",
      ownerName: "Bea Buyer",
      shared: false,
      items: [
        { productId: 50, quantity: 40, note: "" },
        { productId: 100, quantity: 10, note: "" },
      ],
    });
  });

  it("merges into an existing “Favourites” list, keeping its quantities", () => {
    seedUsers();
    const existing = useListStore.getState().createList(
      {
        userId: "u1",
        companyId: "acme",
        ownerName: "Bea Buyer",
        name: FAVOURITES_LIST_NAME,
        description: "",
        shared: false,
      },
      [{ productId: 50, quantity: 80, note: "top shelf" }]
    );
    // Without a cached catalogue every product is kept, starting at quantity 1.
    expect(migrateFavorites({ u1: [50, 51] })).toBe(1);
    expect(favourites()).toHaveLength(1);
    expect(useListStore.getState().lists.find((list) => list.id === existing.id)?.items).toEqual([
      { productId: 50, quantity: 80, note: "top shelf" },
      { productId: 51, quantity: 1, note: "" },
    ]);
    expect(migrateFavorites({})).toBe(0);
  });
});
