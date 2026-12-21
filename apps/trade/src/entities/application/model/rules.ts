import type { MessageKey, TranslationValues } from "@nb/platform/i18n";
import {
  NAME_MAX_LENGTH,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
  validateAddress,
  validateName,
} from "@nb/commerce/account";
import type { PaymentTerms } from "@/entities/user/model/types";
import {
  EMPLOYEE_BANDS,
  INDUSTRIES,
  REFERRAL_SOURCES,
  REQUESTED_TERMS,
  SPEND_BANDS,
  type ApplicationField,
  type ApplicationInput,
  type SpendBand,
  type TradeApplication,
} from "./types";

/** Trade-account application rules (pure, unit-tested). */

export const MESSAGE_MAX_LENGTH = 1000;
export const MAX_CREDIT_LIMIT = 10_000_000;

/** Form order: errors are listed and focused in this order. */
export const APPLICATION_FIELDS: readonly ApplicationField[] = [
  "legalName",
  "tradingName",
  "taxId",
  "industry",
  "website",
  "employees",
  "monthlySpend",
  "contactName",
  "jobTitle",
  "email",
  "phone",
  "line1",
  "line2",
  "city",
  "region",
  "postalCode",
  "country",
  "requestedTerms",
  "referral",
  "message",
  "acceptedTerms",
];

export const EMPTY_APPLICATION: ApplicationInput = {
  legalName: "",
  tradingName: "",
  taxId: "",
  industry: "",
  website: "",
  employees: "",
  monthlySpend: "",
  contactName: "",
  jobTitle: "",
  email: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  region: "",
  postalCode: "",
  country: "US",
  requestedTerms: "NET30",
  referral: "",
  message: "",
  acceptedTerms: false,
};

export type ApplicationErrors = Partial<Record<ApplicationField, MessageKey>>;

/** Registration numbers: EIN 12-3456789, VAT DE123456789, GST 22AAAAA0000A1Z5… (4–24 characters). */
const TAX_ID_PATTERN = /^[A-Z0-9][A-Z0-9 ./-]{3,23}$/i;

export const isValidTaxId = (value: string) =>
  TAX_ID_PATTERN.test(value.trim()) && /\d/.test(value);

/**
 * "acme.com" → "https://acme.com"; "" → "". Returns null for anything that is not a public
 * http(s) address with a dotted host name.
 */
export function normalizeWebsite(value: string): string | null {
  const text = value.trim();
  if (!text) return "";
  const candidate = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(candidate);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (!/^[a-z\d-]+(\.[a-z\d-]+)+$/i.test(url.hostname)) return null;
    return url.href.replace(/\/$/, "");
  } catch {
    return null;
  }
}

const includes = <T extends string>(values: readonly T[], value: string): value is T =>
  (values as readonly string[]).includes(value);

/** Field errors of the application form (empty when it can be submitted). */
export function validateApplication(input: ApplicationInput): ApplicationErrors {
  const errors: ApplicationErrors = {};
  const set = (field: ApplicationField, error: MessageKey | null | undefined) => {
    if (error && !errors[field]) errors[field] = error;
  };

  set("legalName", validateName(input.legalName));
  if (input.tradingName.trim().length > NAME_MAX_LENGTH) set("tradingName", "validation.tooLong");
  if (!input.taxId.trim()) set("taxId", "validation.required");
  else if (!isValidTaxId(input.taxId)) set("taxId", "apply.errors.taxId");
  if (!includes(INDUSTRIES, input.industry)) set("industry", "validation.required");
  if (normalizeWebsite(input.website) === null) set("website", "apply.errors.website");
  if (!EMPLOYEE_BANDS.some((band) => band.id === input.employees))
    set("employees", "validation.required");
  if (!SPEND_BANDS.some((band) => band.id === input.monthlySpend))
    set("monthlySpend", "validation.required");

  set("contactName", validateName(input.contactName));
  set("jobTitle", validateName(input.jobTitle));
  if (!input.email.trim()) set("email", "validation.required");
  else if (!isValidEmail(input.email)) set("email", "validation.email");
  if (!input.phone.trim()) set("phone", "validation.required");
  else if (!isValidPhone(input.phone)) set("phone", "validation.phone");

  const address = validateAddress({ ...billingAddressOf(input), name: "-" });
  for (const field of ["line1", "city", "postalCode", "country"] as const)
    set(field, address[field]);

  if (!includes(REQUESTED_TERMS, input.requestedTerms))
    set("requestedTerms", "validation.required");
  if (input.referral && !includes(REFERRAL_SOURCES, input.referral))
    set("referral", "validation.required");
  if (input.message.trim().length > MESSAGE_MAX_LENGTH) set("message", "validation.tooLong");
  if (!input.acceptedTerms) set("acceptedTerms", "auth.register.termsRequired");
  return errors;
}

/** The billing address as stored: invoices go to the contact at the company's legal name. */
export function billingAddressOf(input: ApplicationInput): TradeApplication["billingAddress"] {
  return {
    label: "",
    name: input.contactName.trim(),
    company: input.legalName.trim(),
    line1: input.line1.trim(),
    line2: input.line2.trim(),
    city: input.city.trim(),
    region: input.region.trim(),
    postalCode: input.postalCode.trim(),
    country: input.country.trim().toUpperCase(),
    phone: input.phone.trim(),
  };
}

/** APP-YYMMDD-NNNN (demo data uses APP-SEED-NNNN). */
const REFERENCE_PATTERN = /^APP-[A-Z0-9]{4,8}-[A-Z0-9]{4,}$/;

/** " app-261217-0042 " → "APP-261217-0042". */
export const normalizeReference = (value: string) => value.trim().toUpperCase();

export const isValidReference = (value: string) =>
  REFERENCE_PATTERN.test(normalizeReference(value));

/** The application with this reference, if it was submitted with this email (both must match). */
export function findApplication(
  applications: readonly TradeApplication[],
  email: string,
  reference: string
): TradeApplication | null {
  const target = normalizeReference(reference);
  const address = normalizeEmail(email);
  return (
    applications.find(
      (application) =>
        application.reference === target && normalizeEmail(application.contact.email) === address
    ) ?? null
  );
}

/** The most recent application submitted with an email address. */
export function latestApplicationFor(
  applications: readonly TradeApplication[],
  email: string
): TradeApplication | null {
  const address = normalizeEmail(email);
  return (
    applications
      .filter((application) => normalizeEmail(application.contact.email) === address)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0] ?? null
  );
}

const SUGGESTED_CREDIT: Record<SpendBand, number> = {
  "lt-1k": 2_500,
  "1k-5k": 10_000,
  "5k-25k": 50_000,
  "25k-100k": 150_000,
  "100k+": 250_000,
};

/** Starting credit limit for the operator: about two months of the expected spend. */
export const suggestedCreditLimit = (terms: PaymentTerms, monthlySpend: SpendBand) =>
  terms === "PREPAID" ? 0 : SUGGESTED_CREDIT[monthlySpend];

/** Net terms need a credit line; prepaid accounts have none. */
export function creditLimitError(terms: PaymentTerms, creditLimit: number): MessageKey | null {
  if (!Number.isFinite(creditLimit) || creditLimit < 0 || creditLimit > MAX_CREDIT_LIMIT)
    return "validation.number";
  if (terms !== "PREPAID" && creditLimit <= 0) return "apply.admin.errors.creditRequired";
  return null;
}

type Translate = (key: MessageKey, values?: TranslationValues) => string;

/** "10–49", "1,000 or more" (numbers in the reader's locale). */
export function employeeBandLabel(id: string, t: Translate): string {
  const band = EMPLOYEE_BANDS.find((item) => item.id === id);
  if (!band) return id;
  return band.max === null
    ? t("apply.range.atLeast", { min: band.min })
    : t("apply.range.between", { min: band.min, max: band.max });
}

/** "Under $1,000", "$5,000–$25,000", "$100,000 or more" (US dollars, whole amounts). */
export function spendBandLabel(id: string, t: Translate, usd: (amount: number) => string): string {
  const band = SPEND_BANDS.find((item) => item.id === id);
  if (!band) return id;
  if (band.max === null) return t("apply.range.atLeast", { min: usd(band.min) });
  if (band.min === 0) return t("apply.range.under", { max: usd(band.max) });
  return t("apply.range.between", { min: usd(band.min), max: usd(band.max) });
}
