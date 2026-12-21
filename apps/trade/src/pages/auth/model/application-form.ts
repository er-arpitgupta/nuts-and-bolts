import type { MessageKey } from "@nb/platform/i18n";
import {
  APPLICATION_FIELDS,
  type ApplicationErrors,
  type ApplicationField,
} from "@/entities/application";

/** Trade-account application form helpers (pure, unit-tested). */

/** Label of every form field (also used by the error summary). */
export const FIELD_LABELS: Record<ApplicationField, MessageKey> = {
  legalName: "apply.fields.legalName",
  tradingName: "apply.fields.tradingName",
  taxId: "apply.fields.taxId",
  industry: "apply.fields.industry",
  website: "apply.fields.website",
  employees: "apply.fields.employees",
  monthlySpend: "apply.fields.monthlySpend",
  contactName: "auth.fields.name",
  jobTitle: "account.profile.jobTitle",
  email: "auth.fields.email",
  phone: "account.profile.phone",
  line1: "account.addresses.line1",
  line2: "account.addresses.line2",
  city: "account.addresses.city",
  region: "account.addresses.region",
  postalCode: "account.addresses.postalCode",
  country: "account.addresses.country",
  requestedTerms: "apply.fields.terms",
  referral: "apply.fields.referral",
  message: "apply.fields.message",
  acceptedTerms: "apply.fields.consent",
};

/** The form's errors in field order (first one = the field to focus). */
export const orderedErrors = (errors: ApplicationErrors) =>
  APPLICATION_FIELDS.flatMap((field) => {
    const error = errors[field];
    return error ? [{ field, error }] : [];
  });
