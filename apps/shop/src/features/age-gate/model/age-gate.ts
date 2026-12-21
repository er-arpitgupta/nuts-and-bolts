import { ADULT_AGE, ageOn } from "@/entities/customer";

/** Age check for 18+ products (pure, unit-tested). */

type AgeStatus = "verified" | "required" | "underage";

/**
 * Whether the shopper may buy a product: anything that is not age-restricted; for 18+ products,
 * signed-in customers are checked against their birth date and everyone else confirms their age
 * once per visit.
 */
export function ageStatus({
  restricted,
  birthDate,
  confirmed,
  today,
}: {
  restricted: boolean;
  birthDate: string | null;
  confirmed: boolean;
  today: Date;
}): AgeStatus {
  if (!restricted) return "verified";
  const age = ageOn(birthDate, today);
  if (age !== null) return age >= ADULT_AGE ? "verified" : "underage";
  return confirmed ? "verified" : "required";
}

export type BirthDateProblem = "required" | "invalid" | "underage";

/** Checks a birth date typed in the age check (YYYY-MM-DD, from a date input). */
export function checkBirthDate(value: string, today: Date): BirthDateProblem | null {
  const text = value.trim();
  if (!text) return "required";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return "invalid";
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  const real =
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  if (!real || year < 1900 || date.getTime() > today.getTime()) return "invalid";
  return (ageOn(text, today) ?? 0) >= ADULT_AGE ? null : "underage";
}
