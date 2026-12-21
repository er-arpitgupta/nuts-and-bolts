import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import {
  getPreferredStoreId,
  sortByPreference,
  togglePreferredStore,
  usePreferredStoreId,
} from "./store";

describe("preferred store", () => {
  it("toggles the store on this device", () => {
    expect(getPreferredStoreId()).toBeNull();
    expect(togglePreferredStore("790100")).toBe(true);
    expect(getPreferredStoreId()).toBe("790100");
    const { result } = renderHook(() => usePreferredStoreId());
    expect(result.current).toBe("790100");
    expect(togglePreferredStore("210000")).toBe(true);
    expect(getPreferredStoreId()).toBe("210000");
    expect(togglePreferredStore("210000")).toBe(false);
    expect(getPreferredStoreId()).toBeNull();
  });

  it("sorts the preferred store first and keeps the others in order", () => {
    const stores = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(sortByPreference(stores, "c").map((store) => store.id)).toEqual(["c", "a", "b"]);
    expect(sortByPreference(stores, null).map((store) => store.id)).toEqual(["a", "b", "c"]);
  });
});
