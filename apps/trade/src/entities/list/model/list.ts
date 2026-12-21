import { useShallow } from "zustand/react/shallow";
import { createId } from "@nb/platform/lib/id";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";

/**
 * Requisition lists: named product lists with quantities for repeat purchasing, optionally shared
 * with the company. Favourites are a list too (the "Save to list" button on products); the old
 * per-user favourites set is migrated at start-up (see app/bootstrap/legacy.ts).
 */

export interface ListItem {
  productId: number;
  quantity: number;
  note: string;
}

export interface RequisitionList {
  id: string;
  userId: string;
  companyId: string;
  ownerName: string;
  name: string;
  description: string;
  shared: boolean;
  createdAt: string;
  updatedAt: string;
  items: ListItem[];
}

export const LIST_NAME_MAX = 60;

interface ListState {
  lists: RequisitionList[];
  createList(
    input: Pick<
      RequisitionList,
      "userId" | "companyId" | "ownerName" | "name" | "description" | "shared"
    >,
    items?: ListItem[]
  ): RequisitionList;
  updateList(
    listId: string,
    patch: Partial<Pick<RequisitionList, "name" | "description" | "shared">>
  ): void;
  deleteList(listId: string): void;
  setItems(listId: string, updater: (items: ListItem[]) => ListItem[]): void;
}

const touch = (list: RequisitionList): RequisitionList => ({
  ...list,
  updatedAt: new Date().toISOString(),
});

export const useListStore = createPersistedStore<ListState>(
  { name: "lists", partialize: ({ lists }) => ({ lists }) },
  (set) => ({
    lists: [],
    createList(input, items = []) {
      const now = new Date().toISOString();
      const list: RequisitionList = {
        ...input,
        id: createId("lst"),
        name: input.name.trim().slice(0, LIST_NAME_MAX),
        description: input.description.trim(),
        createdAt: now,
        updatedAt: now,
        items,
      };
      set((state) => ({ lists: [list, ...state.lists] }));
      return list;
    },
    updateList: (listId, patch) =>
      set((state) => ({
        lists: state.lists.map((list) =>
          list.id === listId
            ? touch({
                ...list,
                ...patch,
                ...(patch.name !== undefined
                  ? { name: patch.name.trim().slice(0, LIST_NAME_MAX) }
                  : {}),
              })
            : list
        ),
      })),
    deleteList: (listId) =>
      set((state) => ({ lists: state.lists.filter((list) => list.id !== listId) })),
    setItems: (listId, updater) =>
      set((state) => ({
        lists: state.lists.map((list) =>
          list.id === listId ? touch({ ...list, items: updater(list.items) }) : list
        ),
      })),
  })
);

/** Adds a product to a list (quantities are summed if it is already there). */
export function addItemToList(listId: string, productId: number, quantity: number): void {
  useListStore
    .getState()
    .setItems(listId, (items) =>
      items.some((item) => item.productId === productId)
        ? items.map((item) =>
            item.productId === productId ? { ...item, quantity: item.quantity + quantity } : item
          )
        : [...items, { productId, quantity, note: "" }]
    );
}

/**
 * The list's items plus the additions for products it does not have yet (existing lines keep
 * their quantity and note; duplicate additions count once).
 */
export const mergeNewItems = (items: readonly ListItem[], additions: readonly ListItem[]) => [
  ...items,
  ...additions.filter(
    (addition, index) =>
      !items.some((item) => item.productId === addition.productId) &&
      additions.findIndex((other) => other.productId === addition.productId) === index
  ),
];

/** Lists the user owns plus lists shared within their company. */
export const useVisibleLists = (
  userId: string | null | undefined,
  companyId: string | null | undefined
) =>
  useListStore(
    useShallow((state) =>
      userId
        ? state.lists.filter(
            (list) => list.userId === userId || (list.shared && list.companyId === companyId)
          )
        : []
    )
  );
