/** ISO 3166-1 codes offered in the address form; names come from Intl.DisplayNames. */
export const COUNTRY_CODES = [
  "US",
  "CA",
  "MX",
  "BR",
  "AR",
  "CL",
  "CO",
  "PE",
  "GB",
  "IE",
  "FR",
  "DE",
  "NL",
  "BE",
  "LU",
  "CH",
  "AT",
  "IT",
  "ES",
  "PT",
  "SE",
  "NO",
  "DK",
  "FI",
  "PL",
  "CZ",
  "GR",
  "TR",
  "AE",
  "SA",
  "QA",
  "IL",
  "EG",
  "ZA",
  "NG",
  "KE",
  "IN",
  "PK",
  "CN",
  "HK",
  "JP",
  "KR",
  "SG",
  "MY",
  "TH",
  "VN",
  "ID",
  "PH",
  "AU",
  "NZ",
] as const;

const displayNames = new Map<string, Intl.DisplayNames | null>();

function namesFor(locale: string): Intl.DisplayNames | null {
  if (!displayNames.has(locale)) {
    try {
      displayNames.set(locale, new Intl.DisplayNames([locale], { type: "region" }));
    } catch {
      displayNames.set(locale, null);
    }
  }
  return displayNames.get(locale) ?? null;
}

/** "CA" → "Canada" (or "Kanada" in German); unknown codes are returned as-is. */
export function countryName(code: string, locale: string): string {
  if (!code) return "";
  try {
    return namesFor(locale)?.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

/** Options sorted by their localised name; `current` is kept even if it is not in the list. */
export function countryOptions(
  locale: string,
  current?: string
): Array<{ code: string; name: string }> {
  const codes: string[] = [...COUNTRY_CODES];
  if (current && !codes.includes(current.toUpperCase())) codes.push(current.toUpperCase());
  const collator = new Intl.Collator(locale);
  return codes
    .map((code) => ({ code, name: countryName(code, locale) }))
    .sort((a, b) => collator.compare(a.name, b.name));
}
