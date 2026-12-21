import type { AddressInput } from "@nb/commerce/account";

/**
 * Address autocomplete (simulated): a small local list stands in for a postal address service.
 * Suggestions match the street, city or postal code as the customer types.
 */
export type AddressSuggestion = Omit<AddressInput, "label" | "name" | "company" | "phone">;

const ADDRESS_SUGGESTIONS: AddressSuggestion[] = [
  {
    line1: "1801 S Congress Ave",
    line2: "",
    city: "Austin",
    region: "TX",
    postalCode: "78704",
    country: "US",
  },
  {
    line1: "500 W 2nd St",
    line2: "",
    city: "Austin",
    region: "TX",
    postalCode: "78701",
    country: "US",
  },
  {
    line1: "350 5th Ave",
    line2: "",
    city: "New York",
    region: "NY",
    postalCode: "10118",
    country: "US",
  },
  {
    line1: "1600 Amphitheatre Pkwy",
    line2: "",
    city: "Mountain View",
    region: "CA",
    postalCode: "94043",
    country: "US",
  },
  {
    line1: "233 S Wacker Dr",
    line2: "",
    city: "Chicago",
    region: "IL",
    postalCode: "60606",
    country: "US",
  },
  {
    line1: "400 Broad St",
    line2: "",
    city: "Seattle",
    region: "WA",
    postalCode: "98109",
    country: "US",
  },
  {
    line1: "290 Bremner Blvd",
    line2: "",
    city: "Toronto",
    region: "ON",
    postalCode: "M5V 3L9",
    country: "CA",
  },
  {
    line1: "1055 W Georgia St",
    line2: "",
    city: "Vancouver",
    region: "BC",
    postalCode: "V6E 3P3",
    country: "CA",
  },
  {
    line1: "221B Baker St",
    line2: "",
    city: "London",
    region: "",
    postalCode: "NW1 6XE",
    country: "GB",
  },
  {
    line1: "Damrak 1",
    line2: "",
    city: "Amsterdam",
    region: "",
    postalCode: "1012 LG",
    country: "NL",
  },
  {
    line1: "Coolsingel 40",
    line2: "",
    city: "Rotterdam",
    region: "",
    postalCode: "3011 AD",
    country: "NL",
  },
  {
    line1: "Unter den Linden 77",
    line2: "",
    city: "Berlin",
    region: "",
    postalCode: "10117",
    country: "DE",
  },
  {
    line1: "Rue de Rivoli 99",
    line2: "",
    city: "Paris",
    region: "",
    postalCode: "75001",
    country: "FR",
  },
  {
    line1: "MG Road 12",
    line2: "",
    city: "Bengaluru",
    region: "KA",
    postalCode: "560001",
    country: "IN",
  },
  {
    line1: "Marine Drive 4",
    line2: "",
    city: "Mumbai",
    region: "MH",
    postalCode: "400020",
    country: "IN",
  },
  {
    line1: "George St 200",
    line2: "",
    city: "Sydney",
    region: "NSW",
    postalCode: "2000",
    country: "AU",
  },
];

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** Up to `limit` addresses whose words start with every word typed (2+ characters). */
export function suggestAddresses(query: string, limit = 5): AddressSuggestion[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length || normalize(query).length < 2) return [];
  return ADDRESS_SUGGESTIONS.filter((suggestion) => {
    const words = normalize(
      [suggestion.line1, suggestion.city, suggestion.region, suggestion.postalCode].join(" ")
    ).split(/[\s,]+/);
    return terms.every((term) => words.some((word) => word.startsWith(term)));
  }).slice(0, limit);
}
