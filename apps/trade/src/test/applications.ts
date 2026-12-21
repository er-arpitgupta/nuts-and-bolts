import { EMPTY_APPLICATION, billingAddressOf } from "@/entities/application/model/rules";
import type { ApplicationInput, TradeApplication } from "@/entities/application/model/types";

/** A complete trade-account application form (unit tests). */
export const VALID_APPLICATION: ApplicationInput = {
  ...EMPTY_APPLICATION,
  legalName: "Harbor View Hotels LLC",
  tradingName: "Harbor View",
  taxId: "12-3456789",
  industry: "hospitality",
  website: "harborview.example",
  employees: "50-249",
  monthlySpend: "5k-25k",
  contactName: "Maria Lopez",
  jobTitle: "Purchasing manager",
  email: "Maria@HarborView.example",
  phone: "+1 415 555 0100",
  line1: "1 Bay Street",
  city: "San Francisco",
  region: "CA",
  postalCode: "94105",
  country: "us",
  requestedTerms: "NET30",
  referral: "trade-show",
  message: "We run 12 hotels.",
  acceptedTerms: true,
};

/** A stored application (pending unless overridden). */
export function applicationRecord(overrides: Partial<TradeApplication> = {}): TradeApplication {
  return {
    id: "app-1",
    reference: "APP-261217-0042",
    status: "pending",
    company: {
      legalName: "Harbor View Hotels LLC",
      tradingName: "",
      taxId: "12-3456789",
      industry: "hospitality",
      website: "",
      employees: "50-249",
      monthlySpend: "5k-25k",
    },
    contact: {
      name: "Maria Lopez",
      jobTitle: "Purchasing manager",
      email: "maria@harborview.example",
      phone: "+1 415 555 0100",
    },
    billingAddress: billingAddressOf(VALID_APPLICATION),
    requestedTerms: "NET30",
    referral: null,
    message: "",
    submittedAt: "2026-12-17T10:00:00.000Z",
    updatedAt: "2026-12-17T10:00:00.000Z",
    decision: null,
    ...overrides,
  };
}
