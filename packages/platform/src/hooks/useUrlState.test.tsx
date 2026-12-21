import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { param, useUrlState } from "./useUrlState";

const schema = {
  q: param.string(),
  page: param.number(1, { min: 1 }),
  tags: param.list(),
  sort: param.enum(["new", "old"] as const, "new"),
};

function setup(initialPath: string, persistKey = "test") {
  let router!: ReturnType<typeof createMemoryRouter>;
  const wrapper = ({ children }: { children: ReactNode }) => {
    router = createMemoryRouter([{ path: "*", element: children }], {
      initialEntries: [initialPath],
    });
    return <RouterProvider router={router} />;
  };
  const hook = renderHook(() => useUrlState(schema, { persistKey }), { wrapper });
  return { ...hook, router: () => router };
}

describe("useUrlState", () => {
  it("parses typed values and falls back to defaults", () => {
    const { result } = setup("/list?q=bolt&page=3&tags=a,b&sort=bogus");
    expect(result.current[0]).toEqual({ q: "bolt", page: 3, tags: ["a", "b"], sort: "new" });
  });

  it("resets the page when another value changes and omits defaults from the URL", () => {
    const { result, router } = setup("/list?page=4");
    act(() => result.current[1]({ q: "nut" }));
    expect(router().state.location.search).toBe("?q=nut");
    act(() => result.current[1]({ page: 2 }));
    expect(result.current[0]).toMatchObject({ q: "nut", page: 2 });
  });

  it("restores the last query when the list is opened again without parameters (stateful pagination)", () => {
    const first = setup("/list");
    act(() => first.result.current[1]({ q: "washer" }));
    act(() => first.result.current[1]({ page: 3 }));
    first.unmount();

    const second = setup("/list");
    expect(second.result.current[0]).toMatchObject({ q: "washer", page: 3 });
  });

  it("forgets the saved query after reset", () => {
    const first = setup("/list");
    act(() => first.result.current[1]({ q: "washer" }));
    act(() => first.result.current[2]());
    first.unmount();
    const second = setup("/list");
    expect(second.result.current[0]).toMatchObject({ q: "", page: 1 });
  });
});
