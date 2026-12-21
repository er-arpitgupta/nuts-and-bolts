import { describe, expect, it } from "vitest";
import { BRANCHES } from "@nb/commerce/location";
import { openingHours, storeAnchor, storesJsonLd } from "./stores";

describe("store structured data", () => {
  it("lists the opening hours of open days only", () => {
    const anchorage = BRANCHES[0]!;
    const hours = openingHours(anchorage);
    expect(hours).toHaveLength(6);
    expect(hours[0]).toEqual({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "https://schema.org/Monday",
      opens: "07:00",
      closes: "17:00",
    });
    expect(hours.at(-1)).toMatchObject({
      dayOfWeek: "https://schema.org/Saturday",
      closes: "12:00",
    });
  });

  it("describes every branch as a Store with address, geo and phone", () => {
    const data = storesJsonLd(BRANCHES, {
      origin: "https://shop.example",
      brand: "Nuts & Bolts Shop",
    });
    expect(data["@graph"]).toHaveLength(BRANCHES.length);
    expect(data["@graph"][0]).toMatchObject({
      "@type": "Store",
      "@id": "https://shop.example/stores#store-790100",
      name: "Nuts & Bolts Shop Anchorage",
      address: { addressLocality: "Anchorage", addressCountry: "US" },
      geo: { latitude: 61.2166 },
    });
    expect(storeAnchor("1")).toBe("store-1");
  });
});
