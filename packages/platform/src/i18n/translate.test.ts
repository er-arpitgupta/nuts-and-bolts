import { describe, expect, it } from "vitest";
import { interpolate, placeholdersOf, selectPlural, translate } from "./translate";
import type { Dictionary } from "./types";

const english: Dictionary = {
  "common.save": "Save",
  "common.items": { one: "{count} item", other: "{count} items" },
};

describe("translate", () => {
  it("interpolates placeholders and formats numbers for the locale", () => {
    expect(interpolate("{count} units for {name}", { count: 1234, name: "Acme" }, "en-US")).toBe(
      "1,234 units for Acme"
    );
    expect(interpolate("{count}", { count: 1234.5 }, "de-DE")).toBe("1.234,5");
    expect(interpolate("{missing}", {}, "en-US")).toBe("{missing}");
  });

  it("selects plural forms with Intl.PluralRules (and an explicit zero)", () => {
    const message = { zero: "none", one: "one", few: "few", many: "many", other: "other" };
    expect(selectPlural(message, 0, "en")).toBe("none");
    expect(selectPlural(message, 1, "en")).toBe("one");
    expect(selectPlural(message, 3, "pl")).toBe("few");
    expect(selectPlural(message, 5, "pl")).toBe("many");
    expect(selectPlural({ other: "x" }, 1, "ja")).toBe("x");
  });

  it("falls back to the fallback dictionary, then to the key", () => {
    expect(translate({}, english, "common.save", undefined, "fr-FR")).toBe("Save");
    expect(
      translate({ "common.save": "Enregistrer" }, english, "common.save", undefined, "fr-FR")
    ).toBe("Enregistrer");
    expect(translate({}, english, "does.not.exist", undefined, "en-US")).toBe("does.not.exist");
    expect(translate({}, english, "common.items", { count: 2 }, "en-US")).toBe("2 items");
  });

  it("lists the placeholders of plain and plural messages", () => {
    expect(placeholdersOf("{a} and {b}")).toEqual(["a", "b"]);
    expect(placeholdersOf({ one: "{count} item", other: "{count} items" })).toEqual(["count"]);
  });
});
