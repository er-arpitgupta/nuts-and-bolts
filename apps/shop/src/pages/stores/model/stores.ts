import type { Branch } from "@nb/commerce/location";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** schema.org opening hours of a branch ("07:00-17:00" per weekday; closed days are omitted). */
export function openingHours(branch: Pick<Branch, "hours">) {
  return branch.hours.flatMap((hours, day) => {
    const match = /^(\d{2}:\d{2})-(\d{2}:\d{2})$/.exec(hours ?? "");
    if (!match) return [];
    return [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: `https://schema.org/${DAYS[day]}`,
        opens: match[1],
        closes: match[2],
      },
    ];
  });
}

/** LocalBusiness (Store) structured data for every branch, as one JSON-LD graph. */
export function storesJsonLd(
  branches: readonly Branch[],
  { origin, brand }: { origin: string; brand: string }
) {
  return {
    "@context": "https://schema.org",
    "@graph": branches.map((branch) => ({
      "@type": "Store",
      "@id": `${origin}/stores#store-${branch.id}`,
      name: `${brand} ${branch.name}`,
      url: `${origin}/stores`,
      telephone: branch.phone,
      address: {
        "@type": "PostalAddress",
        streetAddress: branch.line1,
        addressLocality: branch.city,
        addressRegion: branch.region,
        postalCode: branch.postalCode,
        addressCountry: branch.country,
      },
      geo: { "@type": "GeoCoordinates", latitude: branch.lat, longitude: branch.lng },
      openingHoursSpecification: openingHours(branch),
      parentOrganization: { "@type": "Organization", name: brand, url: origin },
    })),
  };
}

/** Anchor id of a store card (`/stores#store-790100`). */
export const storeAnchor = (id: string) => `store-${id}`;
