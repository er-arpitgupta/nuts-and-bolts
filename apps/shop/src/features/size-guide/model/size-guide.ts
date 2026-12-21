/** Size charts and size suggestions for apparel and shoes (pure, unit-tested). */

interface ApparelSize {
  size: string;
  /** Body measurements in cm: [from, to]. */
  chest: readonly [number, number];
  waist: readonly [number, number];
  hips: readonly [number, number];
}

export const APPAREL_CHART: readonly ApparelSize[] = [
  { size: "XS", chest: [82, 87], waist: [66, 71], hips: [84, 89] },
  { size: "S", chest: [88, 93], waist: [72, 77], hips: [90, 95] },
  { size: "M", chest: [94, 99], waist: [78, 83], hips: [96, 101] },
  { size: "L", chest: [100, 105], waist: [84, 89], hips: [102, 107] },
  { size: "XL", chest: [106, 111], waist: [90, 95], hips: [108, 113] },
];

interface ShoeSize {
  eu: string;
  uk: number;
  usMen: number;
  usWomen: number;
  /** Longest foot length the size fits, in cm. */
  footCm: number;
}

export const SHOE_CHART: readonly ShoeSize[] = [
  { eu: "37", uk: 4, usMen: 5, usWomen: 6.5, footCm: 23.5 },
  { eu: "38", uk: 5, usMen: 6, usWomen: 7.5, footCm: 24.1 },
  { eu: "39", uk: 6, usMen: 7, usWomen: 8.5, footCm: 24.8 },
  { eu: "40", uk: 6.5, usMen: 7.5, usWomen: 9, footCm: 25.4 },
  { eu: "41", uk: 7.5, usMen: 8.5, usWomen: 10, footCm: 26 },
  { eu: "42", uk: 8, usMen: 9, usWomen: 10.5, footCm: 26.7 },
  { eu: "43", uk: 9, usMen: 10, usWomen: 11.5, footCm: 27.3 },
  { eu: "44", uk: 9.5, usMen: 10.5, usWomen: 12, footCm: 28 },
];

export type LengthUnit = "cm" | "in";

const INCH = 2.54;

/** A length in cm shown in `unit` (inches to one decimal). */
export const fromCm = (cm: number, unit: LengthUnit) =>
  unit === "cm" ? cm : Math.round((cm / INCH) * 10) / 10;

/** A typed length in `unit` back to cm. */
export const toCm = (value: number, unit: LengthUnit) => (unit === "cm" ? value : value * INCH);

/**
 * The clothing size for a chest measurement (cm). Between two sizes the larger one is suggested;
 * null more than 5 cm outside the chart.
 */
export function suggestApparelSize(chestCm: number): string | null {
  if (!Number.isFinite(chestCm) || chestCm <= 0) return null;
  const first = APPAREL_CHART[0]!;
  const last = APPAREL_CHART.at(-1)!;
  if (chestCm < first.chest[0] - 5 || chestCm > last.chest[1] + 5) return null;
  if (chestCm <= first.chest[1]) return first.size;
  return APPAREL_CHART.find((row) => chestCm <= row.chest[1])?.size ?? last.size;
}

/** The smallest EU shoe size that fits a foot length (cm); null when it is outside the chart. */
export function suggestShoeSize(footCm: number): string | null {
  if (!Number.isFinite(footCm) || footCm < SHOE_CHART[0]!.footCm - 1.5) return null;
  return SHOE_CHART.find((row) => footCm <= row.footCm)?.eu ?? null;
}
