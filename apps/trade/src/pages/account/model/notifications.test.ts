import { describe, expect, it } from "vitest";
import { filterNotifications, groupByDay } from "./notifications";

const at = (year: number, month: number, day: number, hour = 12, minute = 0) =>
  new Date(year, month - 1, day, hour, minute).toISOString();

describe("groupByDay", () => {
  const now = new Date(2026, 11, 16, 9, 30);

  it("labels today, yesterday and older days in local time and keeps the input order", () => {
    const items = [
      { id: "a", createdAt: at(2026, 12, 16, 8) },
      { id: "b", createdAt: at(2026, 12, 16, 0, 5) },
      { id: "c", createdAt: at(2026, 12, 15, 23, 59) },
      { id: "d", createdAt: at(2026, 12, 15, 0, 0) },
      { id: "e", createdAt: at(2026, 12, 1) },
    ];
    const groups = groupByDay(items, now);
    expect(
      groups.map((group) => [group.kind, group.key, group.items.map((item) => item.id)])
    ).toEqual([
      ["today", "2026-12-16", ["a", "b"]],
      ["yesterday", "2026-12-15", ["c", "d"]],
      ["date", "2026-12-01", ["e"]],
    ]);
    expect(groups[2]!.date).toEqual(new Date(2026, 11, 1));
  });

  it("handles month and year boundaries for yesterday", () => {
    const newYear = new Date(2027, 0, 1, 10);
    const groups = groupByDay([{ createdAt: at(2026, 12, 31, 22) }], newYear);
    expect(groups[0]!.kind).toBe("yesterday");
  });

  it("merges non-adjacent items of the same day and skips invalid dates", () => {
    const groups = groupByDay(
      [
        { id: 1, createdAt: at(2026, 12, 10) },
        { id: 2, createdAt: "not a date" },
        { id: 3, createdAt: at(2026, 12, 9) },
        { id: 4, createdAt: at(2026, 12, 10, 7) },
      ],
      now
    );
    expect(groups.map((group) => group.items.map((item) => item.id))).toEqual([[1, 4], [3]]);
  });

  it("returns no groups for no items", () => {
    expect(groupByDay([], now)).toEqual([]);
  });
});

describe("filterNotifications", () => {
  it("sorts newest first and filters unread", () => {
    const items = [
      { id: "old", createdAt: at(2026, 12, 1), readAt: null },
      { id: "new", createdAt: at(2026, 12, 14), readAt: at(2026, 12, 14) },
      { id: "mid", createdAt: at(2026, 12, 7), readAt: null },
    ];
    expect(filterNotifications(items, "all").map((item) => item.id)).toEqual(["new", "mid", "old"]);
    expect(filterNotifications(items, "unread").map((item) => item.id)).toEqual(["mid", "old"]);
  });
});
