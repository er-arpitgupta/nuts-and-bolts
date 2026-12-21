import type { Address, Company, PaymentTerms } from "@/entities/user/model/types";

/**
 * Trade-account applications: a business applies, the store operator reviews the details and
 * either opens the account (company, credit terms, first administrator) or declines it.
 */

export const APPLICATION_STATUSES = ["pending", "approved", "rejected"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

/** Industries we sell to (labels: `apply.industry.<id>`). */
export const INDUSTRIES = [
  "food-service",
  "hospitality",
  "retail",
  "office",
  "education",
  "healthcare",
  "construction",
  "manufacturing",
  "sports",
  "other",
] as const;
export type Industry = (typeof INDUSTRIES)[number];

/** Company size by number of employees (`max: null` = no upper bound). */
export const EMPLOYEE_BANDS = [
  { id: "1-9", min: 1, max: 9 },
  { id: "10-49", min: 10, max: 49 },
  { id: "50-249", min: 50, max: 249 },
  { id: "250-999", min: 250, max: 999 },
  { id: "1000+", min: 1000, max: null },
] as const;
export type EmployeeBand = (typeof EMPLOYEE_BANDS)[number]["id"];

/** Expected spend per month in USD (`max: null` = no upper bound). */
export const SPEND_BANDS = [
  { id: "lt-1k", min: 0, max: 1_000 },
  { id: "1k-5k", min: 1_000, max: 5_000 },
  { id: "5k-25k", min: 5_000, max: 25_000 },
  { id: "25k-100k", min: 25_000, max: 100_000 },
  { id: "100k+", min: 100_000, max: null },
] as const;
export type SpendBand = (typeof SPEND_BANDS)[number]["id"];

/** Payment terms an applicant can ask for (net terms need a credit check). */
export const REQUESTED_TERMS = [
  "PREPAID",
  "NET30",
  "NET60",
] as const satisfies readonly PaymentTerms[];

/** "How did you hear about us?" (labels: `apply.referral.<id>`). */
export const REFERRAL_SOURCES = [
  "search",
  "recommendation",
  "trade-show",
  "sales-rep",
  "social",
  "other",
] as const;
export type ReferralSource = (typeof REFERRAL_SOURCES)[number];

export type AccountManager = Company["accountManager"];

/** Account managers the operator can assign to a new trade account. */
export const ACCOUNT_MANAGERS: readonly AccountManager[] = [
  { name: "Jordan Lee", email: "jordan.lee@nutsandbolts.example", phone: "+1 (800) 555-0142" },
  { name: "Priya Raman", email: "priya.raman@nutsandbolts.example", phone: "+1 (800) 555-0157" },
  { name: "Marcus Chen", email: "marcus.chen@nutsandbolts.example", phone: "+1 (800) 555-0163" },
];

/** What the application form collects (flat, so every field has its own error). */
export interface ApplicationInput {
  legalName: string;
  tradingName: string;
  taxId: string;
  industry: Industry | "";
  website: string;
  employees: EmployeeBand | "";
  monthlySpend: SpendBand | "";
  contactName: string;
  jobTitle: string;
  email: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  requestedTerms: PaymentTerms;
  referral: ReferralSource | "";
  message: string;
  acceptedTerms: boolean;
}

export type ApplicationField = keyof ApplicationInput;

/** The operator's decision. Approval opens the account; a rejection always gives a reason. */
type ApplicationDecision =
  | {
      outcome: "approved";
      decidedAt: string;
      decidedBy: string;
      companyId: string;
      userId: string;
      paymentTerms: PaymentTerms;
      creditLimit: number;
      accountManager: AccountManager;
    }
  | { outcome: "rejected"; decidedAt: string; decidedBy: string; reason: string };

export interface TradeApplication {
  id: string;
  /** Shown to the applicant: APP-YYMMDD-NNNN. */
  reference: string;
  status: ApplicationStatus;
  company: {
    legalName: string;
    tradingName: string;
    taxId: string;
    industry: Industry;
    /** Normalised to an absolute https:// URL, or empty. */
    website: string;
    employees: EmployeeBand;
    monthlySpend: SpendBand;
  };
  contact: { name: string; jobTitle: string; email: string; phone: string };
  billingAddress: Omit<Address, "id">;
  requestedTerms: PaymentTerms;
  referral: ReferralSource | null;
  message: string;
  submittedAt: string;
  updatedAt: string;
  decision: ApplicationDecision | null;
}
